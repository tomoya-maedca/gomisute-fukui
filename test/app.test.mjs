import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as L from '../public/lib.js';

const data = JSON.parse(fs.readFileSync(new URL('../public/data/data.json', import.meta.url)));
const area = Object.fromEntries(Object.keys(data.calendars).map((a) => [a, L.decodeArea(data, a)]));
const MONTHU = ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8', 'a9', 'a10'];
const TUEFRI = Object.keys(area).filter((a) => !MONTHU.includes(a));
const has = (a, d, t) => area[a].get(d)?.includes(t) ?? false;

test('23地区すべてに、全期間・全種類の収集日がある', () => {
  assert.equal(Object.keys(area).length, 23);
  for (const [a, days] of Object.entries(area)) {
    for (const t of L.IDS) assert.ok([...days.values()].some((x) => x.includes(t)), `${a} ${t}`);
    for (const d of days.keys()) assert.ok(d >= data.start && d <= data.end);
  }
});

test('市の早見表に書かれた令和8年度の特別収集・年末年始と一致する', () => {
  for (const a of MONTHU) {
    for (const d of ['2026-07-20', '2026-09-21', '2026-12-28', '2027-01-04']) assert.ok(has(a, d, 'burn'), `${a} ${d}`);
    for (const d of ['2026-05-04', '2026-10-12', '2026-11-23']) assert.ok(!has(a, d, 'burn'), `${a} ${d}`);
  }
  for (const a of TUEFRI) {
    for (const d of ['2026-08-11', '2026-12-29']) assert.ok(has(a, d, 'burn'), `${a} ${d}`);
    for (const d of ['2026-05-05', '2026-09-22', '2026-11-03']) assert.ok(!has(a, d, 'burn'), `${a} ${d}`);
  }
  for (const a of Object.keys(area)) for (const d of ['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03']) assert.ok(!area[a].has(d), `${a} ${d}`);
});

test('電池類は、どの地区でもびんと同じ日', () => {
  for (const [a, days] of Object.entries(area)) for (const [d, ts] of days) assert.equal(ts.includes('battery'), ts.includes('glass'), `${a} ${d}`);
});

test('町名はすべて地区か問い合わせに結びつき、重複しない', () => {
  assert.equal(new Set(data.towns.map((t) => t.n)).size, data.towns.length);
  for (const t of data.towns) {
    assert.ok(t.a === 'ask' || area[t.a], t.n);
    assert.ok('あかさたなはまやらわ'.includes(t.g), `${t.n} ${t.g}`);
  }
  const of = (n) => data.towns.find((t) => t.n === n)?.a;
  assert.deepEqual(['明里町', '円山1丁目', '宝永1〜4丁目', '赤坂町'].map(of), ['a5', 'a4', 'a1', 'ask']);
});

test('朝7時を境に、次に出せる日が切り替わる（日本時間）', () => {
  const at = (s) => L.firstUsable(L.nowJST(Date.parse(s)));
  assert.equal(at('2027-01-04T06:59:00+09:00'), '2027-01-04');
  assert.equal(at('2027-01-04T07:00:00+09:00'), '2027-01-05');
  assert.equal(at('2026-12-31T23:30:00+09:00'), '2027-01-01');
  assert.deepEqual(L.nextAny(area.a5, '2027-01-02', data.end), { date: '2027-01-04', types: ['burn'] });
});

test('分別の検索: 呼び名・かな・余分な語でも見つかる', () => {
  const top = (q, r = 'fm') => L.search(data.items[r], q)[0]?.n;
  assert.equal(top('モバイルバッテリー'), 'モバイルバッテリー');
  assert.equal(top('もばいる'), 'モバイルバッテリー');
  assert.equal(top('スマホ'), 'スマートフォン');
  assert.equal(top('段ボール'), 'ダンボール');
  for (const r of ['fm', 'ks']) assert.equal(top('生ごみ', r), '生ごみ');
  assert.equal(top('レシート'), '感熱紙');
  assert.equal(top('古いフライパン'), 'フライパン');
  assert.equal(L.search(data.items.fm, 'zzzz').length, 0);
  assert.equal(L.search(data.items.fm, '  ').length, 0);
});

test('市の資料を優先した分別になっている', () => {
  const c = (n, r = 'fm') => data.items[r].find((i) => i.n === n)?.c;
  for (const r of ['fm', 'ks']) {
    assert.equal(c('充電式電池', r), 'battery');
    assert.equal(c('スプレー缶', r), 'spray');
    for (const i of data.items[r]) assert.ok(L.TYPES[i.c] || L.OTHERS[i.c], i.n);
  }
  assert.equal(c('消しゴム'), 'burn');
});

test('福井・美山区域のプラスチックは2027年6月に切り替わる', () => {
  const it = data.items.fm.find((i) => i.n === 'CDケース');
  assert.equal(L.resolveItem(it, '2027-05-31').c, 'nonburn');
  assert.equal(L.resolveItem(it, '2027-06-01').c, 'plastic');
  assert.equal(L.typeInfo('plastic', 'fm', '2027-05-31').label, 'プラスチック製容器包装');
  assert.equal(L.typeInfo('plastic', 'fm', '2027-06-01').label, 'プラスチック資源');
  assert.equal(L.typeInfo('plastic', 'ks', '2026-04-01').label, 'プラスチック資源');
});

test('カレンダー書き出し: 時刻・件数・形式', () => {
  const opt = { days: area.a5, area: 'a5', region: 'fm', town: '明里町', from: '2027-01-02', types: L.IDS, stamp: 0 };
  const eve = L.buildICS({ ...opt, timing: 'eve' });
  const first = (s) => s.split('BEGIN:VEVENT')[1];
  assert.match(first(eve), /DTSTART:20270103T110000Z/); // 1/3 20:00 JST
  assert.match(first(eve), /SUMMARY:明日は燃やせるごみ/);
  const morning = L.buildICS({ ...opt, timing: 'morning' });
  assert.match(first(morning), /DTSTART:20270103T213000Z/); // 1/4 6:30 JST
  assert.match(first(morning), /SUMMARY:今日は燃やせるごみ/);
  assert.equal(eve.match(/BEGIN:VEVENT/g).length, L.icsEvents(area.a5, opt).length);
  assert.equal(new Set(eve.match(/UID:\S+/g)).size, eve.match(/UID:/g).length);
  for (const l of eve.split('\r\n')) assert.ok(new TextEncoder().encode(l).length <= 75, l);
  assert.ok(!/[^\r]\n/.test(eve));
  assert.equal(L.buildICS({ ...opt, types: ['lamp'], timing: 'eve' }).includes('燃やせるごみ、'), false);
});

test('一覧: どの品目も、分類と五十音のどちらからでも見つかる', () => {
  for (const r of ['fm', 'ks']) {
    for (const date of ['2027-01-01', '2027-06-01']) {
      const n = (key, vals) => vals.reduce((s, v) => s + L.browse(data.items[r], { [key]: v }, date).length, 0);
      assert.equal(n('c', L.CATEGORIES), data.items[r].length);
      assert.equal(n('g', L.GYOS), data.items[r].length);
    }
  }
  const names = L.browse(data.items.fm, { c: 'burn' }, '2027-01-01').map((i) => i.n);
  assert.ok(names.includes('生ごみ'));
  for (const t of L.IDS) assert.ok(L.typeInfo(t, 'fm', '2027-01-01').ex, t);
});

test('品目: 重複がなく、すべてにジャンルがあり、素材違いは1つにまとまる', () => {
  for (const r of ['fm', 'ks']) {
    const ns = data.items[r].map((i) => i.n);
    assert.equal(new Set(ns).size, ns.length);
    const words = ns.map((n) => n.split(/[・（）、]/).filter(Boolean).sort().join());
    assert.deepEqual(words.filter((w, i) => words.indexOf(w) !== i), []);
    for (const i of data.items[r]) assert.ok(L.GENRES[i.j], i.n);
    const n = Object.keys(L.GENRES).reduce((s, j) => s + L.browse(data.items[r], { j }, '2027-01-01').length, 0);
    assert.equal(n, data.items[r].length);
  }
  const find = (q) => L.group(L.search(data.items.fm, q));
  assert.equal(find('はんこ').length, 1);
  assert.equal(find('豆電球').length, 1);
  assert.equal(find('点灯管').length, 1);
  assert.deepEqual(find('はし')[0].rows.map((i) => [L.variantName(i.n), i.c]), [['木製', 'burn'], ['金属製・プラスチック製', 'nonburn']]);
  // まとめた元の呼び名でも見つかり、安全上の注意が残る
  assert.match(find('セトモノ')[0].rows[0].t, /キケン/);
  assert.equal(find('ヘアドライヤー')[0].name, 'ドライヤー');
});

test('定型の補足だけを短くし、ほかの注意は残す', () => {
  assert.equal(L.shortNote({ c: 'nonburn', t: '指定袋に入らないもの、重さが5kg以上のものは燃やせない粗大ごみ（施設持込）' }), '大きいもの・5kg以上は粗大ごみ');
  assert.equal(L.shortNote({ c: 'no', t: '市では処理できません。購入先に相談してください' }), '購入先に相談してください');
  assert.equal(L.shortNote({ c: 'burn', t: '40cm角に切る' }), '40cm角に切る');
  assert.equal(L.shortNote({ c: 'burn' }), '');
});

test('持ち込み先: 市の表どおりの回収品目で、連絡先とリンクがそろっている', async () => {
  const P = await import('../public/places.js');
  for (const p of P.PLACES) {
    assert.match(p.tel, /^0776-\d{2}-\d{4}$/, p.name);
    assert.match(p.addr, /^(福井市|永平寺町)/, p.name);
    assert.match(p.url, /^https:\/\/www\.city\.fukui\.lg\.jp\//, p.name);
    assert.ok(p.takes.length && p.takes.every((t) => P.PLACE_KINDS[t]), p.name);
    assert.ok(P.PLACE_GROUPS[p.group]);
  }
  const names = (k) => P.placesFor(k).filter((p) => p.group === 'wakeruba').map((p) => p.name);
  for (const k of ['paper', 'can', 'glass', 'pet']) assert.equal(names(k).length, 4, k);
  assert.deepEqual(names('battery'), ['収集資源センター', 'クリーンセンター']);
  assert.ok(!names('lamp').includes('増田喜 福井営業所') && names('lamp').length === 3);
  assert.deepEqual(names('plastic'), ['福井環境事業 二日市リサイクルセンター']);
  assert.equal(P.placeKind('group'), 'paper');
  assert.equal(P.placeKind('burn'), null);
});
