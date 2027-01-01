// sources/ の公開データから public/data/data.json を作る。矛盾があれば失敗させる。
import fs from 'node:fs';
import path from 'node:path';
import { parseCalendar } from './calendar.mjs';
import { parseDictionary, norm } from './dictionary.mjs';
import { OVERRIDES, ALIASES } from './overrides.mjs';
import { GENRE_ITEMS, MERGE } from './genres.mjs';
import { baseName } from '../public/lib.js';

const ROOT = new URL('..', import.meta.url).pathname;
const src = (f) => path.join(ROOT, 'sources', f);
const errors = [];
const notes = [];

function csv(file) {
  const text = new TextDecoder('shift_jis').decode(fs.readFileSync(file));
  const rows = [];
  let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell.replace(/\r$/, '')); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [head, ...body] = rows.filter((r) => r.length > 1);
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h, (r[i] ?? '').trim()])));
}

// ---- 収集日 ----
export const CODE = { burn: 'b', nonburn: 'n', plastic: 'p', glass: 'g', battery: 'k', can: 'c', paper: 'a', pet: 't', lamp: 'l' };
const files = fs.readdirSync(src('cal')).map((f) => f.match(/^(\w+)-(R\d+)-A4\.pdf$/)).filter(Boolean);
const years = [...new Set(files.map((m) => m[2]))].sort((a, b) => a.slice(1) - b.slice(1));
const areas = {};
for (const [, id, fy] of files) {
  const a4 = parseCalendar(src(`cal/${id}-${fy}-A4.pdf`));
  const a3 = parseCalendar(src(`cal/${id}-${fy}-A3.pdf`));
  const want = +fy.slice(1) + 2018;
  for (const [n, c] of [['A4', a4], ['A3', a3]]) {
    if (c.fiscalYear !== want || c.months !== 12 || c.warnings.length) errors.push(`${id}-${fy}-${n}: 年度${c.fiscalYear} ${c.months}か月 ${c.warnings}`);
  }
  if (JSON.stringify(a4.days) !== JSON.stringify(a3.days)) errors.push(`${id}-${fy}: A4版とA3版が一致しません`);
  // 美山のカレンダーには「電池類」の記載がないが、市の早見表では「びん」と同じ日
  const hasBattery = Object.values(a4.days).some((d) => d.includes('battery'));
  if (!hasBattery) {
    if (!/^m/.test(id)) errors.push(`${id}-${fy}: 電池類の収集日がありません`);
    for (const d of Object.values(a4.days)) if (d.includes('glass')) d.push('battery');
  }
  (areas[id] ??= {})[fy] = a4.days;
}
const start = `${+years[0].slice(1) + 2018}-04-01`;
const end = `${+years.at(-1).slice(1) + 2019}-03-31`;
const calendars = {};
for (const [id, byYear] of Object.entries(areas)) {
  for (const y of years) if (!byYear[y]) errors.push(`${id}: ${y} のカレンダーがありません`);
  const all = Object.assign({}, ...Object.values(byYear));
  const list = [];
  for (let t = Date.parse(start); t <= Date.parse(end); t += 864e5) {
    list.push((all[new Date(t).toISOString().slice(0, 10)] ?? []).map((i) => CODE[i]).join(''));
  }
  calendars[id] = list.join(',');
}

// ---- 町名 ----
const key = (s) => s.normalize('NFKC').replace(/\s/g, '').replace(/ヶ/g, 'ケ').replace(/燈/g, '灯').replace(/・/g, '.').replace(/[〜～]/g, '~');
const html = fs.readFileSync(src('pages/index.html'), 'utf8');
const city = new Map();
let gyo = '';
for (const m of html.matchAll(/<h\d[^>]*>([\s\S]*?)<\/h\d>|<a[^>]+href="(\/gomi\/[^"#]*html)"[^>]*>([\s\S]*?)<\/a>/g)) {
  const text = (m[1] ?? m[3]).replace(/<[^>]+>|&nbsp;/g, '').trim();
  if (m[1] !== undefined) { if (/^[あかさたなはまやらわ]行$/.test(text)) gyo = text[0]; continue; }
  if (m[2].includes('/gomi/fukui/')) city.set(key(text), { id: path.basename(m[2], '.html'), name: text.normalize('NFKC').replace(/\s/g, ''), gyo });
}
const COLS = ['空きびん・電池類', '空き缶', 'ダンボール・紙製容器・紙パック', 'ペットボトル類', '蛍光灯', 'プラスチック資源', '燃やせるごみ', '燃やせないごみ'];
const ASK = '問い合わせ';
const rows = csv(src('towns.csv'));
const sigOf = (r) => COLS.map((c) => r[c]).join('|');
// 町名が完全一致する行から「収集曜日の組み合わせ → 地区」の対応を得て、表記の違う町に当てはめる
const votes = {};
for (const r of rows) {
  const c = city.get(key(r['地区名']));
  if (c && c.id !== 'none' && !sigOf(r).includes(ASK)) ((votes[sigOf(r)] ??= {})[c.id] ??= []).push(r['地区名']);
}
const sig2area = {};
for (const [s, v] of Object.entries(votes)) sig2area[s] = Object.entries(v).sort((a, b) => b[1].length - a[1].length)[0][0];
const AREA_FIX = { '宝永1~4丁目': 'a1', '松本1~4丁目': 'a1', '大瀬町5.6字': 'ask', '大手1.2.3丁目(北側)': 'a7', '大手3丁目(北側以外)': 'a7' };
const CHECK_NOTE = {
  '大町（江崎）': 'プラスチックの曜日が、市の索引では月曜、県のデータでは木曜になっています。収集資源センターに確認してください。',
};
const towns = [];
for (const r of rows) {
  const name = r['地区名'].normalize('NFKC').replace(/\s/g, '').replace(/\(/g, '（').replace(/\)/g, '）').replace(/~/g, '〜');
  const k = key(r['地区名']);
  const hit = city.get(k), s = sigOf(r), biko = r['備考'];
  const t = { n: name, k: r['読み'], g: r['行'] };
  if (biko.startsWith('美山')) t.a = biko.includes('1月') || biko.includes('１月') ? 'm1' : 'm2';
  else if (biko.startsWith('越廼')) t.a = s.includes(ASK) ? 'ask' : 'k1';
  else if (/^清水[西北]/.test(biko)) t.a = 's1';
  else if (/^清水/.test(biko)) t.a = 's2';
  else if (hit) {
    t.a = hit.id === 'none' ? 'ask' : hit.id;
    if (t.a !== 'ask' && s.includes(ASK)) t.w = '県のデータでは「収集日は問い合わせ」となっています。初めて使う前に収集資源センターに確認してください。';
    if (t.a !== 'ask' && !s.includes(ASK) && sig2area[s] !== hit.id && !CHECK_NOTE[name]) errors.push(`${name}: 市=${hit.id} 県=${sig2area[s]}`);
  } else t.a = AREA_FIX[k] ?? (s.includes(ASK) ? 'ask' : sig2area[s]);
  if (CHECK_NOTE[name]) t.w = CHECK_NOTE[name];
  if (biko.includes('冬季') && t.a !== 'ask') t.w = '冬のあいだは収集が変わることがあります。収集資源センターに確認してください。';
  if (name === '大瀬町5・6字') t.w = '市のカレンダーに該当する地区がありません。';
  if (!t.a) errors.push(`${name}: 地区を決められません`);
  if (t.a === 'ask' && hit && hit.id === 'none' && !s.includes(ASK)) notes.push(`${name}: 市の索引に合わせて問い合わせ扱い`);
  t.r = t.a === 'ask' ? (/^(越廼|清水)/.test(biko) ? 'ks' : 'fm') : (/^[ks]/.test(t.a) ? 'ks' : 'fm');
  towns.push(t);
}
// 市の索引にだけある町（すべて問い合わせ扱い）
const have = new Set(rows.map((r) => key(r['地区名'])));
for (const [k, c] of city) if (c.id === 'none' && !have.has(k)) towns.push({ n: c.name, k: '', g: c.gyo, a: 'ask', r: 'fm' });
const names = towns.map((t) => t.n);
names.filter((n, i) => names.indexOf(n) !== i).forEach((n) => notes.push(`町名の重複: ${n}`));

// ---- 分別 ----
const CAT = {
  燃やせるごみ: 'burn', 燃やせないごみ: 'nonburn', プラスチック製容器包装: 'plastic', プラスチック資源: 'plastic', 空きびん: 'glass', 空き缶: 'can',
  'ダンボール・紙製容器・紙パック': 'paper', ペットボトル類: 'pet', 蛍光灯: 'lamp', '蛍光灯（資源）': 'lamp', '電池類（資源）': 'battery', 小型家電: 'small',
  '燃やせる粗大ごみ（施設持込）': 'bulkyBurn', '燃やせない粗大ごみ（施設持込）': 'bulkyNon', 回収不可: 'no',
};
const items = {};
for (const region of ['fm', 'ks']) {
  const o = OVERRIDES[region], used = new Set();
  const list = [];
  for (const r of csv(src(`sort-${region}.csv`))) {
    const n = r['物品名'].trim();
    if (o.remove.includes(n)) { used.add(n); continue; }
    const it = { n, k: r['キーワード'], c: CAT[r['区分']], t: r['条件'].trim() };
    if (!it.c) errors.push(`${region} ${n}: 未知の区分 ${r['区分']}`);
    const url = it.t.match(/https?:\/\/[\w./-]+/)?.[0];
    it.t = it.t.replace(/詳しくは[^。]*?[（(]https?[^)）]*[)）][^。]*。?/g, '').replace(/びん・乾電池の日に出す。?/, '').replace(/ものもの/g, 'もの')
      .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/㎝/g, 'cm').replace(/㎏/g, 'kg').trim();
    if (url) it.u = url.replace('http:', 'https:');
    if (o.set[n]) { Object.assign(it, o.set[n]); used.add(n); }
    if (it.c === 'no' && it.t.includes('集団資源回収')) it.c = 'group';
    if (ALIASES[n.replace(/（.*/, '')]) it.s = ALIASES[n.replace(/（.*/, '')];
    for (const k of ['t', 'u']) if (!it[k]) delete it[k];
    list.push(it);
  }
  for (const a of o.add) { const it = { ...a }; if (!it.t) delete it.t; const al = ALIASES[it.n.replace(/（.*/, '')]; if (al) it.s = al; list.push(it); }
  for (const n of [...Object.keys(o.set), ...o.remove]) if (!used.has(n)) errors.push(`${region}: 補正対象「${n}」がCSVにありません`);
  list.sort((a, b) => a.k.localeCompare(b.k, 'ja'));
  items[region] = list;
  // 市の検索帳PDFと再照合
  const by = Map.groupBy(list, (i) => norm(i.n));
  let same = 0;
  for (const p of parseDictionary(src(`sort-${region}.pdf`))) {
    const c = by.get(norm(p.n));
    if (!c) { notes.push(`${region} 市PDFのみ: ${p.n}（${p.c}）`); continue; }
    if (c.some((i) => i.c === p.c || (i.c === 'group' && p.c === 'no'))) same++;
    else errors.push(`${region} 分別の不一致: ${p.n} 市=${p.c} アプリ=${c.map((i) => i.c)}`);
  }
  console.log(`分別 ${region}: ${list.length}品目、市PDFと一致 ${same}`);
}
// 令和9年6月からの福井・美山区域の変更。先行する越廼・清水区域の分別を移行先の目安にする
const ks = new Map(items.ks.map((i) => [norm(i.n), i]));
const changed = [];
for (const i of items.fm) {
  const j = ks.get(norm(i.n));
  if (!i.x && j && !i.n.includes('アルミ') && i.c === 'nonburn' && (j.c === 'plastic' || j.c === 'burn')) {
    i.x = { c: j.c, ...(j.t ? { t: j.t } : {}) };
    changed.push(`${i.n}→${j.c}`);
  }
}

// 呼び名違いの重複をまとめ、ジャンルを付ける（市PDFとの照合後に行う）
const genreOf = new Map(Object.entries(GENRE_ITEMS).flatMap(([g, l]) => l.split('|').map((n) => [n, g])));
for (const region of ['fm', 'ks']) {
  const all = items[region], out = all.filter((i) => !MERGE[baseName(i.n)]);
  const plain = (t) => norm(t ?? '');
  for (const i of all.filter((v) => MERGE[baseName(v.n)])) {
    const to = MERGE[baseName(i.n)];
    const same = out.filter((v) => baseName(v.n) === to && v.c === i.c);
    if (!same.length) {
      const other = out.filter((v) => baseName(v.n) === to);
      if (other.length) errors.push(`${region} まとめられません: ${i.n}=${i.c} → ${other.map((v) => `${v.n}=${v.c}`)}`);
      else { notes.push(`${region} まとめ先がないため残す: ${i.n}`); out.push(i); }
      continue;
    }
    // まとめ先に補足がない、または短いときは、詳しいほうを残す
    for (const v of same) if (i.t && (!v.t || plain(i.t).startsWith(plain(v.t)))) v.t = i.t;
    if (i.t && !same.some((v) => plain(v.t) === plain(i.t) && v.x?.c === i.x?.c)) notes.push(`${region} 補足が違う: ${i.n}「${i.t ?? ''}」→ ${same[0].n}「${same[0].t ?? ''}」`);
    for (const v of out.filter((o) => baseName(o.n) === to)) v.s = [...new Set([...(v.s ?? '').split(' '), ...(i.s ?? '').split(' '), baseName(i.n), i.k])].filter(Boolean).join(' ');
  }
  const seen = new Set();
  items[region] = out.filter((i) => {
    i.n = i.n.replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/㎝/g, 'cm').replace(/Ｔ/g, 'T');
    i.j = genreOf.get(baseName(i.n));
    if (!i.j) errors.push(`${region} ジャンルなし: ${baseName(i.n)}`);
    const id = `${i.n}|${i.c}`;
    if (seen.has(id)) { notes.push(`${region} 同名の重複を削除: ${i.n}`); return false; }
    return seen.add(id);
  }).sort((a, b) => a.k.localeCompare(b.k, 'ja'));
  console.log(`${region}: ${all.length} → ${items[region].length}品目（${new Set(items[region].map((i) => baseName(i.n))).size}まとまり）`);
}

for (const n of notes) console.log('確認:', n);
console.log(`6月の変更: ${changed.length}品目`);
if (process.argv.includes('-v')) console.log(changed.join(' '));
if (errors.length) { console.error(errors.map((e) => `エラー: ${e}`).join('\n')); process.exit(1); }
fs.mkdirSync(path.join(ROOT, 'public/data'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'public/data/data.json'), JSON.stringify({ start, end, calendars, towns, items }));
const count = towns.reduce((o, t) => ((o[t.a] = (o[t.a] ?? 0) + 1), o), {});
console.log(`収集日 ${start}〜${end} ${Object.keys(calendars).length}地区 / 町名 ${towns.length}`, count);
