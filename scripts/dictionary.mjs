// 市の「ごみの分別検索帳」PDFを表として読み取る（県CSVとの照合用）
import { execFileSync } from 'node:child_process';

export const CATEGORY = {
  燃やせるごみ: 'burn', 燃やせないごみ: 'nonburn', プラスチック製容器包装: 'plastic', プラスチック資源: 'plastic',
  'びん（資源）': 'glass', '缶（資源）': 'can', '紙パック（資源）': 'paper', '紙製容器（資源）': 'paper', 'ダンボール（資源）': 'paper',
  'ペットボトル（資源）': 'pet', '蛍光灯（資源）': 'lamp', '電池類（資源）': 'battery', 'スプレー缶・カートリッジボンベ': 'spray',
  小型家電: 'small', '粗大ごみ（可燃）': 'bulkyBurn', '粗大ごみ（不燃）': 'bulkyNon', '×': 'no',
};

export const norm = (s) => s.normalize('NFKC').replace(/[\s・、,。.]/g, '');

export function parseDictionary(file) {
  const out = execFileSync('pdftotext', ['-bbox', file, '-'], { encoding: 'utf8', maxBuffer: 1 << 26 });
  const pages = [];
  for (const line of out.split('\n')) {
    if (line.includes('<page ')) pages.push([]);
    const m = line.match(/xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">(.*?)</);
    if (m) pages.at(-1).push({ x: +m[1], y: (+m[2] + +m[4]) / 2, t: m[5] });
  }
  const rows = [];
  for (const ws of pages) {
    const head = ws.find((w) => w.t === '分別区分');
    const top = head ? head.y + 6 : 0;
    if (ws.some((w) => w.t === '要')) continue; // 冒頭の注意ページ
    const cells = [];
    for (const w of ws.filter((w) => w.x > 195 && w.x < 312 && w.y > top && !/^(区分|.行)$|版）/.test(w.t)).sort((a, b) => a.y - b.y)) {
      const p = cells.at(-1);
      if (p && w.y - p.y < 13) { p.c += w.t; p.y = (p.y + w.y) / 2; } else cells.push({ y: w.y, c: w.t, n: '', t: '' });
    }
    if (!cells.length) continue;
    for (const w of ws.filter((w) => w.y > top).sort((a, b) => Math.round(a.y / 3) - Math.round(b.y / 3) || a.x - b.x)) {
      const near = cells.reduce((a, b) => (Math.abs(a.y - w.y) <= Math.abs(b.y - w.y) ? a : b));
      if (Math.abs(near.y - w.y) > 40) continue;
      if (w.x >= 40 && w.x <= 195) near.n += w.t;
      else if (w.x >= 312) near.t += w.t;
    }
    rows.push(...cells.filter((c) => c.n && CATEGORY[c.c]).map(({ n, c, t }) => ({ n: n.replace(/^品名/, ''), c: CATEGORY[c], t: t.replace(/^補足/, '') })));
  }
  return rows;
}
