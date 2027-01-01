// 福井市・福井県の公開データを sources/ に取得する（同時4接続まで）
import fs from 'node:fs/promises';
import path from 'node:path';

const CITY = 'https://www.city.fukui.lg.jp';
const PREF = 'https://www.pref.fukui.lg.jp/doc/dx-suishin';
const ROOT = new URL('../sources/', import.meta.url).pathname;
// 市のページのリンク先が誤っている場合の差し替え（A9の令和9年度が令和8年度のPDFを指している）
const URL_FIX = { 'a9:R9:A4': 'R9-A9-A4.pdf', 'a9:R9:A3': 'R9-A9-A3.pdf' };

async function get(url, file) {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(40_000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const b = Buffer.from(await r.arrayBuffer());
      if (file.endsWith('.pdf') && b.subarray(0, 4).toString() !== '%PDF') throw new Error('PDFではありません');
      await fs.writeFile(path.join(ROOT, file), b);
      return b;
    } catch (e) { if (i >= 2) throw new Error(`${url}: ${e.message}`); }
  }
}
async function pool(jobs, n = 4) {
  const q = [...jobs];
  await Promise.all(Array.from({ length: n }, async () => { while (q.length) await q.shift()(); }));
}

await fs.mkdir(path.join(ROOT, 'cal'), { recursive: true });
await fs.mkdir(path.join(ROOT, 'pages'), { recursive: true });
const index = (await get(`${CITY}/gomi/index.html`, 'pages/index.html')).toString('utf8');
const pages = [...new Set([...index.matchAll(/href="(\/gomi\/[^"#]*html)"/g)].map((m) => m[1]))]
  .filter((u) => !/gomi\/index|none\.html/.test(u));
const cals = [];
await pool(pages.map((u) => async () => {
  const id = path.basename(u, '.html');
  const html = (await get(CITY + u, `pages/${id}.html`)).toString('utf8');
  for (const m of html.matchAll(/href="\.\/([^"]+\.pdf)"[^>]*>([^<]*(?:<(?!\/a)[^>]*>[^<]*)*)<\/a>/g)) {
    const y = m[2].match(/カレンダー\s*(\d{4})年4月/);
    if (!y) continue;
    const fy = `R${+y[1] - 2018}`, size = m[2].includes('12カ月一覧') ? 'A3' : 'A4';
    const fix = URL_FIX[`${id}:${fy}:${size}`];
    const rel = fix ? path.join(path.dirname(m[1]), fix) : m[1];
    cals.push(() => get(new URL(rel, CITY + u).href, `cal/${id}-${fy}-${size}.pdf`));
  }
}));
await pool([...cals,
  () => get(`${PREF}/list_ct_gomisyusyubi_d/fil/fukuishisyusyubi.csv`, 'towns.csv'),
  () => get(`${PREF}/list_ct_gomibunbetu_d/fil/fukui_miyamabunbetu.csv`, 'sort-fm.csv'),
  () => get(`${PREF}/list_ct_gomibunbetu_d/fil/koshino_shimizubunbetu_.csv`, 'sort-ks.csv'),
  () => get(`${CITY}/kurasi/kankyo/kgomi/gomile_d/fil/fm.pdf`, 'sort-fm.pdf'),
  () => get(`${CITY}/kurasi/kankyo/kgomi/gomile_d/fil/ks.pdf`, 'sort-ks.pdf'),
]);
console.log(`取得完了: ${pages.length}地区 / カレンダー${cals.length}件`);
