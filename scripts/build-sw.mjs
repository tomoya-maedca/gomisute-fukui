// 配信ファイルの内容からキャッシュ名を決め、更新時に古いキャッシュが残らないようにする
import fs from 'node:fs';
import { createHash } from 'node:crypto';
const PUB = new URL('../public/', import.meta.url).pathname;
const files = fs.readdirSync(PUB, { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile() && f.name !== 'sw.js' && !f.name.startsWith('.'))
  .map((f) => `${f.parentPath}/${f.name}`.replace(/\/+/g, '/').slice(PUB.length)).sort();
const tpl = fs.readFileSync(new URL('sw.template.js', import.meta.url), 'utf8');
const hash = createHash('sha256').update(tpl);
for (const f of files) hash.update(f).update(fs.readFileSync(PUB + f));
fs.writeFileSync(`${PUB}sw.js`, tpl.replace('__HASH__', hash.digest('hex').slice(0, 12))
  .replace('__FILES__', JSON.stringify(['./', ...files.filter((f) => f !== 'index.html')])));
console.log(`sw.js: ${files.length}ファイル`);
