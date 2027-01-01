// 画面に依存しない処理（テスト対象）
export const TYPES = {
  burn: { code: 'b', label: '燃やせるごみ', short: '可燃', shape: 'bag', lines: ['燃やせる', 'ごみ'],
    ex: '生ごみ、紙くず、紙おむつ、衣類、革・ゴム製品、木くず',
    how: '指定袋に入れて、1袋5kgまで。生ごみは水を切り、布は40cm角に切ります。' },
  nonburn: { code: 'n', label: '燃やせないごみ', short: '不燃', shape: 'bag', lines: ['燃やせない', 'ごみ'],
    ex: '金属、陶器、ガラス、プラスチックの日用品や文具、アルミ箔、傘',
    how: '指定袋に入れて、1袋5kgまで。割れ物は紙に包んで「キケン」と書きます。' },
  plastic: { code: 'p', label: 'プラスチック製容器包装', short: 'プラ', shape: 'bag', lines: ['プラスチック', '製容器包装'],
    ex: '袋、ラベル、カップ、トレイ、ボトル、フタ、ネット',
    how: '指定袋に入れます。軽くすすぎ、小袋にまとめずばらばらに入れます。' },
  glass: { code: 'g', label: '空きびん', short: 'びん', shape: 'crate', lines: ['びん'],
    ex: '飲み物や食べ物のびん',
    how: '中をすすいで、色別のコンテナに入れます。化粧品のびんは燃やせないごみです。' },
  battery: { code: 'k', label: '電池類', short: '電池', shape: 'crate', lines: ['電池類'],
    ex: '乾電池、充電式電池、モバイルバッテリー、スマートフォン、加熱式たばこ、電気カミソリ',
    how: '電極をテープで覆い、透明か半透明の袋に入れて黒いコンテナへ。A4サイズ以下・1kg以下に限ります。膨らんだもの、壊れたものは出せません。市役所や収集資源センターの窓口に持ち込んでください。' },
  can: { code: 'c', label: '空き缶', short: '缶', shape: 'bag', lines: ['缶'],
    ex: '飲み物の缶、缶詰、お菓子や海苔の缶',
    how: '中をすすいで、指定袋か透明・半透明の袋に入れます。' },
  paper: { code: 'a', label: 'ダンボール・紙製容器・紙パック', short: '古紙', shape: 'bundle', lines: ['古紙'],
    ex: 'ダンボール、紙の空箱、紙パック',
    how: 'つぶして紙ひもでしばるか、紙袋に入れます。紙パックは別にまとめます。新聞と雑誌は集団資源回収へ。' },
  pet: { code: 't', label: 'ペットボトル', short: 'ペット', shape: 'bag', lines: ['ペット', 'ボトル'],
    ex: 'PETマークの付いた飲み物、酒、調味料のボトル',
    how: 'フタとラベルを外し、中をすすいで、指定袋か透明・半透明の袋に入れます。' },
  lamp: { code: 'l', label: '蛍光灯', short: '蛍光灯', shape: 'crate', lines: ['蛍光灯'],
    ex: '蛍光灯、水銀体温計、水銀血圧計',
    how: '買ったときのケースか新聞紙で包み、専用の収集箱へ。割れたもの、LED、白熱灯は燃やせないごみです。' },
};
// 収集日を持たない区分。via があれば、その収集日に出せる
export const OTHERS = {
  spray: { label: 'スプレー缶・ボンベ', via: 'nonburn', color: 'nonburn',
    how: '中身を使い切って穴を開け、燃やせないごみとは別の透明・半透明の袋に入れて、燃やせないごみの日に出します。' },
  small: { label: '小型家電', via: 'nonburn', color: 'none',
    how: '回収拠点に持ち込むと無料でリサイクルされます。充電池を内蔵したものは、燃やせないごみには出さず、回収拠点か電池類の日へ。',
    url: 'https://www.city.fukui.lg.jp/kurasi/kankyo/kgomi/kogatakaden.html', urlText: '回収拠点を見る' },
  bulkyBurn: { label: '粗大ごみ（燃やせる）', color: 'none',
    how: '指定袋に入らないもの、5kg以上のものが粗大ごみです。ごみステーションには出せません。クリーンセンターか収集資源センターに持ち込むか、戸別収集（有料・予約制、0776-35-0052）を申し込みます。',
    url: 'https://www.city.fukui.lg.jp/kurasi/kankyo/kgomi/sodai_kobetu.html', urlText: '戸別収集と料金を見る' },
  bulkyNon: { label: '粗大ごみ（燃やせない）', color: 'none',
    how: '指定袋に入らないもの、5kg以上のものが粗大ごみです。ごみステーションには出せません。収集資源センターに持ち込むか、戸別収集（有料・予約制、0776-35-0052）を申し込みます。',
    url: 'https://www.city.fukui.lg.jp/kurasi/kankyo/kgomi/sodai_kobetu.html', urlText: '戸別収集と料金を見る' },
  group: { label: '集団資源回収', color: 'paper', how: 'ごみステーションでは収集しません。地域の集団資源回収に出すか、古紙業者や市の回収拠点に持ち込みます。紙ひもで十字にしばります。' },
  no: { label: '市では処理できません', color: 'no', how: 'ごみステーションにも市の施設にも出せません。買った店や専門の業者に相談してください。' },
};
export const IDS = Object.keys(TYPES);
const BY_CODE = Object.fromEntries(IDS.map((i) => [TYPES[i].code, i]));

// 福井・美山区域は令和9年6月に「プラスチック資源」へ切り替わる
export const PLASTIC_CHANGE = '2027-06-01';
export const isNewPlastic = (region, date) => region === 'ks' || date >= PLASTIC_CHANGE;

const DAY = 864e5;
export const addDays = (d, n) => new Date(Date.parse(d) + n * DAY).toISOString().slice(0, 10);
export const diffDays = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);
export const weekday = (d) => '日月火水木金土'[new Date(d).getUTCDay()];
export const fmt = (d) => `${+d.slice(5, 7)}月${+d.slice(8)}日（${weekday(d)}）`;
// 端末の時間帯にかかわらず日本時間で判定する
export function nowJST(ms = Date.now()) {
  const s = new Date(ms + 9 * 36e5).toISOString();
  return { date: s.slice(0, 10), hour: +s.slice(11, 13), stamp: s };
}

export function decodeArea(data, area) {
  const days = new Map();
  data.calendars[area]?.split(',').forEach((s, i) => {
    if (s) days.set(addDays(data.start, i), [...s].map((c) => BY_CODE[c]));
  });
  return days;
}
// 朝7時を過ぎたら、その日の分はもう出せない
export const firstUsable = (now) => (now.hour < 7 ? now.date : addDays(now.date, 1));

export function nextAny(days, from, end) {
  for (let d = from; d <= end; d = addDays(d, 1)) if (days.has(d)) return { date: d, types: days.get(d) };
  return null;
}
export function nextOf(days, type, from, end) {
  for (let d = from; d <= end; d = addDays(d, 1)) if (days.get(d)?.includes(type)) return d;
  return null;
}
export function relative(today, d) {
  const n = diffDays(today, d);
  return ['今日', '明日', 'あさって'][n] ?? `${n}日後`;
}
export function typeInfo(id, region, date) {
  const t = TYPES[id] ?? OTHERS[id];
  if (id === 'nonburn' && isNewPlastic(region, date)) return { ...t, ex: '金属、陶器、ガラス、アルミ箔、傘、金属が付いて外せないプラスチック' };
  if (id === 'plastic' && isNewPlastic(region, date)) {
    return { ...t, label: 'プラスチック資源', lines: ['プラスチック', '資源'],
      ex: '袋、カップ、トレイ、ボトル、フタ、食器、保存容器、歯ブラシ、CDケース',
      how: '指定袋に入れます。容器や包装に加え、プラスチックだけでできた50cm以内・厚さ5mm以内の製品も出せます。軽くすすぎ、ばらばらに入れます。' };
  }
  return t;
}
// 分別が切り替わる品目は、日付に応じた区分を返す
export function resolveItem(item, date) {
  if (!item.x) return { ...item, state: 'same' };
  if (date >= PLASTIC_CHANGE) return { ...item, c: item.x.c, t: item.x.t, state: 'changed' };
  return { ...item, state: 'upcoming' };
}

// 一覧で繰り返される定型の補足を短くする（意味は変えない）
export const shortNote = (item) => (item.t ?? '')
  .replace(/^市では処理できません。?/, item.c === 'no' ? '' : '$&')
  .replace(/指定袋に入らないもの、重さが5kg以上のものは燃やせ(る|ない)粗大ごみ（施設持込）/g, '大きいもの・5kg以上は粗大ごみ')
  .trim();

// ---- 一覧 ----
export const GENRES = {
  kitchen: '台所・調理用品', pack: '容器・包装・びん・缶', appliance: '家電・電池・照明', furniture: '家具・寝具・インテリア',
  clothes: '衣類・靴・身につけるもの', clean: '洗面・掃除・薬', paper: '本・紙・文具', hobby: 'おもちゃ・趣味・スポーツ',
  care: 'ベビー・介護・ペット', house: '庭・工具・住まいの部材', danger: '車・自転車・油・危険物',
};
export const baseName = (n) => n.replace(/[（(].*/, '').trim();
export const variantName = (n) => n.slice(baseName(n).length).trim().replace(/^[（(]|[）)]$/g, '').replace(/）（/g, '、');
// 「はし（木製）」「はし（金属製）」のような素材違いを1つにまとめる（元の並び順を保つ）
export function group(items) {
  const m = new Map();
  for (const i of items) { const b = baseName(i.n); if (!m.has(b)) m.set(b, []); m.get(b).push(i); }
  return [...m].map(([name, rows]) => (rows.length === 1 ? { name: rows[0].n, rows } : { name, rows }));
}

export const CATEGORIES = [...IDS, ...Object.keys(OTHERS)];
const GYO = {
  あ: 'あいうえおぁぃぅぇぉゔ', か: 'かきくけこがぎぐげご', さ: 'さしすせそざじずぜぞ', た: 'たちつてとだぢづでどっ', な: 'なにぬねの',
  は: 'はひふへほばびぶべぼぱぴぷぺぽ', ま: 'まみむめも', や: 'やゆよゃゅょ', ら: 'らりるれろ', わ: 'わをん',
};
export const GYOS = Object.keys(GYO);
export const GYO_ID = { あ: 'a', か: 'ka', さ: 'sa', た: 'ta', な: 'na', は: 'ha', ま: 'ma', や: 'ya', ら: 'ra', わ: 'wa' };
export const gyoOf = (item) => GYOS.find((g) => GYO[g].includes(fold(item.k || item.n)[0]));
// by: { c: 区分 } / { j: ジャンル } / { g: 行 }。date は分別の切り替わり判定に使う
export function browse(items, by, date) {
  return items.map((i) => resolveItem(i, date)).filter((i) => (by.c ? i.c === by.c : by.j ? i.j === by.j : gyoOf(i) === by.g));
}

export const fold = (s) => s.normalize('NFKC').toLowerCase()
  .replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60)).replace(/[\s・、。（）()]/g, '');
export function search(items, query) {
  const terms = query.trim().split(/[\s　]+/).map(fold).filter(Boolean);
  if (!terms.length) return [];
  const q = terms.join('');
  const scored = [];
  for (const it of items) {
    const f = (it._f ??= { n: fold(it.n), base: fold(it.n.replace(/[（(].*/, '')), k: fold(it.k ?? ''), s: (it.s ?? '').split(' ').map(fold).filter(Boolean) });
    if (!terms.every((t) => f.n.includes(t) || f.k.includes(t) || f.s.some((s) => s.includes(t)))) continue;
    const heads = [f.base, f.k, ...f.s];
    const score = heads.includes(q) ? 0 : heads.some((h) => h.startsWith(q)) ? 1 : 2;
    scored.push({ it, score, len: f.n.length });
  }
  // 「古いフライパン」のように余分な語が付いた入力でも拾う
  if (!scored.length && q.length >= 3) {
    for (const it of items) {
      const hit = [it._f.base, it._f.k, ...it._f.s].filter((h) => h.length >= 2 && q.includes(h)).sort((a, b) => b.length - a.length)[0];
      if (hit) scored.push({ it, score: 3, len: -hit.length });
    }
  }
  return scored.sort((a, b) => a.score - b.score || a.len - b.len).map((s) => s.it);
}

// ---- カレンダー取り込み（iCalendar） ----
const esc = (s) => s.replace(/\\/g, '\\\\').replace(/[;,]/g, (c) => `\\${c}`).replace(/\n/g, '\\n');
function foldLine(line) { // 75オクテットで折り返す（RFC 5545）
  const enc = new TextEncoder();
  const out = [];
  let cur = '', size = 0;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    if (size + n > (out.length ? 74 : 75)) { out.push(cur); cur = ''; size = 0; }
    cur += ch; size += n;
  }
  return [...out, cur].join('\r\n ');
}
const utc = (ms) => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, '');
export function icsEvents(days, { from, types }) {
  return [...days].filter(([d]) => d >= from).map(([d, ts]) => [d, ts.filter((t) => types.includes(t))]).filter(([, ts]) => ts.length);
}
// timing: 'eve' = 前日20:00 / 'morning' = 当日6:30
export function buildICS({ days, area, region, town, from, types, timing, stamp = Date.now() }) {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//gomisute-fukui//JA', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    `X-WR-CALNAME:${esc(`ごみ収集日（${town}）`)}`];
  for (const [d, ts] of icsEvents(days, { from, types })) {
    const jst0 = Date.parse(d) - 9 * 36e5;
    const at = timing === 'eve' ? jst0 - 4 * 36e5 : jst0 + 6.5 * 36e5;
    const info = ts.map((t) => typeInfo(t, region, d));
    const title = `${timing === 'eve' ? '明日' : '今日'}は${info.map((i) => i.label).join('、')}`;
    lines.push('BEGIN:VEVENT', `UID:${area}-${d}@gomisute-fukui`, `DTSTAMP:${utc(stamp)}`, `DTSTART:${utc(at)}`, `DTEND:${utc(at + 15 * 6e4)}`,
      `SUMMARY:${esc(title)}`,
      `DESCRIPTION:${esc(`${fmt(d)}の朝7時ごろまでに出します。\n${info.map((i) => `${i.label}: ${i.how}`).join('\n')}`)}`,
      'TRANSP:TRANSPARENT', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT0S', `DESCRIPTION:${esc(title)}`, 'END:VALARM', 'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return `${lines.map(foldLine).join('\r\n')}\r\n`;
}
