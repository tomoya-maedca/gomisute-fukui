// 市の収集カレンダーPDFを日付データに変換する
import { execFileSync } from 'node:child_process';

// PDF上の表記 → 種別ID
export const LABELS = {
  可燃: 'burn', 不燃: 'nonburn', プラ: 'plastic', びん: 'glass', 電池類: 'battery',
  缶: 'can', 古紙: 'paper', ペット: 'pet', 蛍光灯: 'lamp',
};
const WEEK = '日月火水木金土';

function words(file) {
  const out = execFileSync('pdftotext', ['-bbox', file, '-'], { encoding: 'utf8', maxBuffer: 1 << 26 });
  let page = 0;
  const list = [];
  for (const line of out.split('\n')) {
    if (line.includes('<page ')) page++;
    const m = line.match(/xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">(.*?)</);
    if (m) list.push({ page, x: (+m[1] + +m[3]) / 2, x0: +m[1], y: +m[2], t: m[5] });
  }
  return list;
}

export function parseCalendar(file) {
  const ws = words(file);
  const warnings = [];
  const unknown = new Set();
  const days = {};
  const title = ws.map((w) => w.t).join(' ').match(/令和\d+\((\d{4})\)/);
  const heads = [];
  for (const w of ws) {
    const y = w.t.match(/^(\d{4})年(?:(\d{1,2})月?)?$/);
    if (!y) continue;
    const near = ws.filter((v) => v.page === w.page && Math.abs(v.y - w.y) < 3 && v.x > w.x && v.x < w.x + 70);
    const mo = y[2] ?? near.map((v) => v.t.match(/^(\d{1,2})月?$/)?.[1]).find(Boolean);
    if (mo) heads.push({ ...w, year: +y[1], month: +mo });
  }
  for (const h of heads) {
    // 見出しの直下にある曜日行から、7列のx座標を得る
    const cols = [...WEEK].map((c) =>
      ws.filter((v) => v.page === h.page && v.t === c && v.y > h.y && v.y < h.y + 30 && v.x > h.x0 - 30)
        .sort((a, b) => a.x - b.x)[0]);
    if (cols.some((c) => !c)) { warnings.push(`${h.year}-${h.month}: 曜日行が不足`); continue; }
    const step = (cols[6].x - cols[0].x) / 6;
    const top = cols[0].y;
    const below = heads.filter((o) => o.page === h.page && o.y > h.y + 30 && Math.abs(o.x0 - h.x0) < 20).map((o) => o.y);
    const bottom = Math.min(Infinity, ...below);
    const block = ws.filter((v) => v.page === h.page && v.y > top + 3 && v.y < bottom - 3
      && v.x > cols[0].x - step / 2 - 1 && v.x < cols[6].x + step / 2 + 1);
    const last = new Date(Date.UTC(h.year, h.month, 0)).getUTCDate();
    const col = (v) => Math.round((v.x - cols[0].x) / step);
    const colOfNum = (v) => Math.floor((v.x0 - (cols[0].x - step / 2)) / step + 0.02);
    const nums = block.filter((v) => /^\d{1,2}$/.test(v.t) && +v.t >= 1 && +v.t <= last)
      .map((v) => ({ ...v, d: +v.t, c: colOfNum(v) }))
      .filter((v) => new Date(Date.UTC(h.year, h.month - 1, v.d)).getUTCDay() === v.c);
    if (new Set(nums.map((n) => n.d)).size !== last) warnings.push(`${h.year}-${h.month}: 日付 ${new Set(nums.map((n) => n.d)).size}/${last}`);
    for (const v of block) {
      const id = LABELS[v.t];
      if (!id) { if (!/^[\d\s]+$/.test(v.t)) unknown.add(v.t); continue; }
      const cell = nums.filter((n) => n.c === col(v) && n.y < v.y).sort((a, b) => b.y - a.y)[0];
      if (!cell) { warnings.push(`${h.year}-${h.month}: 「${v.t}」の日付が不明`); continue; }
      const key = `${h.year}-${String(h.month).padStart(2, '0')}-${String(cell.d).padStart(2, '0')}`;
      (days[key] ??= new Set()).add(id);
    }
  }
  const order = Object.values(LABELS);
  return {
    fiscalYear: title ? +title[1] : null, months: heads.length, warnings, unknown: [...unknown],
    days: Object.fromEntries(Object.entries(days).sort().map(([k, s]) => [k, order.filter((i) => s.has(i))])),
  };
}
