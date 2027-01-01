// 県のCSV（曜日ルール）と市のPDF（日付）という別々の資料を突き合わせる。sources/ があるときだけ動く
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { decodeArea, weekday } from '../public/lib.js';

const csvFile = new URL('../sources/towns.csv', import.meta.url);
const data = JSON.parse(fs.readFileSync(new URL('../public/data/data.json', import.meta.url)));
const HOLIDAYS = new Set(('2026-04-29 2026-05-03 2026-05-04 2026-05-05 2026-05-06 2026-07-20 2026-08-11 2026-09-21 2026-09-22 2026-09-23 2026-10-12 2026-11-03 2026-11-23 '
  + '2027-01-01 2027-01-11 2027-02-11 2027-02-23 2027-03-21 2027-03-22 2027-04-29 2027-05-03 2027-05-04 2027-05-05 2027-07-19 2027-08-11 2027-09-20 2027-09-23 2027-10-11 2027-11-03 2027-11-23 '
  + '2028-01-01 2028-01-10 2028-02-11 2028-02-23 2028-03-20').split(' '));
const yearEnd = (d) => /-(12-(29|30|31)|01-0[123])$/.test(d);

test('曜日ルールから外れる日は、祝日・年末年始・美山の冬季だけ', { skip: !fs.existsSync(csvFile) }, () => {
  const rows = new TextDecoder('shift_jis').decode(fs.readFileSync(csvFile)).trim().split(/\r?\n/).slice(1).map((l) => l.split(','));
  const rules = new Map();
  for (const t of data.towns) {
    if (t.a === 'ask' || t.w || rules.has(t.a)) continue;
    const r = rows.find((x) => x[2].normalize('NFKC').replace(/\s/g, '') === t.n);
    if (r) rules.set(t.a, r.slice(4, 12));
  }
  assert.ok(rules.size >= 21, `${rules.size}地区`);
  const ids = ['glass', 'can', 'paper', 'pet', 'lamp', 'plastic', 'burn', 'nonburn'];
  let checked = 0;
  for (const [a, rule] of rules) {
    const days = decodeArea(data, a);
    for (let t = Date.parse(data.start); t <= Date.parse(data.end); t += 864e5) {
      const d = new Date(t).toISOString().slice(0, 10), m = +d.slice(5, 7), nth = Math.ceil(+d.slice(8) / 7);
      if (HOLIDAYS.has(d) || yearEnd(d) || (/^m/.test(a) && m <= 2)) continue;
      ids.forEach((id, i) => {
        const r = rule[i], w = r.replace(/[奇偶]数月/, ''), n = r.replace(/\D/g, '');
        const want = w.includes(weekday(d)) && (!n || n.includes(nth)) && !(r.includes('奇') && m % 2 === 0) && !(r.includes('偶') && m % 2 === 1);
        assert.equal(days.get(d)?.includes(id) ?? false, want, `${a} ${d} ${id} ${r}`);
        checked++;
      });
    }
  }
  assert.ok(checked > 100_000);
});
