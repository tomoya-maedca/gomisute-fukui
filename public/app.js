import {
  CATEGORIES, GENRES, GYO_ID, GYOS, IDS, TYPES, PLASTIC_CHANGE, addDays, browse, buildICS, decodeArea, firstUsable, fmt, fold, group, icsEvents,
  nextAny, nextOf, nowJST, relative, resolveItem, search, shortNote, typeInfo, variantName,
} from './lib.js';
import { genreIcon } from './icons.js';
import { GUIDES, PLACE_GROUPS, PLACE_KINDS, mapUrl, placeKind, placesFor } from './places.js';

const $ = (id) => document.getElementById(id);
const h = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const store = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* 保存できない環境では毎回選ぶ */ } },
};

// Claudeの公開ページとして開いたときは、ファイル保存に専用の機能を使う（使えない人にはボタンを出さない）
const onClaude = !!window.claude?.use;
let saver = null;
let canExport = !onClaude;

let data, town, days = new Map(), now = nowJST(), month;

// ---- 絵 ----
function picture(id, info) {
  const two = info.lines.length > 1;
  const longest = Math.max(...info.lines.map((l) => l.length));
  const size = Math.min(two ? 44 : 56, 186 / longest);
  const mid = { bag: 184, crate: 178, bundle: 150 }[info.shape];
  const text = info.lines.map((l, i) => `<text x="140" y="${mid + (two ? (i ? size * 0.72 : -size * 0.42) : size * 0.2)}" font-size="${size}">${h(l)}</text>`).join('');
  const shape = {
    bag: `<path class="fill" d="M118 66C96 52 92 26 106 14c12 2 24 10 34 24 10-14 22-22 34-24 14 12 10 38-12 52 42 16 84 62 92 122 6 46-10 66-40 70-44 6-104 6-148 0-30-4-46-24-40-70 8-60 50-106 92-122Z"/>
      <path class="line" d="M114 68c16 7 36 7 52 0M128 82c-10 8-20 18-26 28M152 82c10 8 20 18 26 28"/>`,
    crate: `<path class="fill" d="M22 78h236l-16 168a14 14 0 0 1-14 12H52a14 14 0 0 1-14-12Z"/><path class="line" d="M14 78h252M108 100h64"/>`,
    bundle: `<path class="fill" d="M30 62h220v190H30Z"/><path class="line" d="M30 82h220M30 232h220M62 62v190M218 62v190"/>`,
  }[info.shape];
  return `<svg class="pic c-${id}" viewBox="0 0 280 270" role="img" aria-label="${h(info.label)}">${shape}<g class="print">${text}</g></svg>`;
}
const mark = (color) => `<span class="mark c-${color}" aria-hidden="true"></span>`;

const placeLink = (c) => (placeKind(c) ? `<p><a href="#place-${placeKind(c)}">持ち込める場所を見る</a></p>` : '');
const contents = (id, info) => `<p class="ex">${h(info.ex)}など</p><p>${h(info.how)}</p><p><a href="#c-${id}">${h(info.label)}の品目をすべて見る</a></p>${placeLink(id)}`;

// ---- ホーム ----
function renderHome() {
  now = nowJST();
  const el = $('home');
  const btn = $('town-button');
  btn.hidden = !town;
  if (!town) {
    el.innerHTML = `<section class="welcome"><h2>町名を選ぶと、次に出すごみがわかります</h2>
      <p>選ぶのは最初の1回だけです。分別だけを調べるなら、上の欄に品目を入れてください。</p>
      <button type="button" class="primary" data-town>町名を選ぶ</button></section>`;
    return;
  }
  btn.innerHTML = `<b title="${h(town.n)}">${h(town.n)}</b><span>変更</span>`;
  const warn = town.w ? `<p class="notice">${h(town.w)} <a href="tel:0776350052">0776-35-0052</a></p>` : '';
  if (town.a === 'ask') {
    el.innerHTML = `<section class="welcome"><h2>${h(town.n)}の収集日は公開されていません</h2>${warn}
      <p>地区の公民館か、収集資源センターに問い合わせてください。平日の8時30分から17時まで受け付けています（12時から13時を除く）。分別は上の欄から調べられます。</p>
      <a class="primary" href="tel:0776350052">0776-35-0052に電話する</a></section>`;
    return;
  }
  const from = firstUsable(now), next = nextAny(days, from, data.end);
  if (!next) {
    el.innerHTML = '<section class="welcome"><h2>収集日のデータが期限切れです</h2><p>通信できる場所で開き直すと、新しいデータを取得します。直らないときは市のカレンダーを確認してください。</p></section>';
    return;
  }
  const infos = next.types.map((t) => [t, typeInfo(t, town.r, next.date)]);
  const todayTypes = now.hour >= 7 && days.get(now.date);
  const list = IDS.map((t) => ({ t, d: nextOf(days, t, from, data.end), info: typeInfo(t, town.r, from) }))
    .sort((a, b) => (a.d ?? '9').localeCompare(b.d ?? '9'));
  const change = town.r === 'fm' && now.date < PLASTIC_CHANGE && now.date >= '2026-12-01'
    ? '<p class="notice">2027年6月から、プラスチックの分別が変わります。プラスチックだけでできた製品も資源として出せるようになります。<a href="https://www.city.fukui.lg.jp/kurasi/kankyo/kgomi/p072672.html">市の案内を見る</a></p>' : '';
  el.innerHTML = `${warn}
    <section class="next" aria-labelledby="next-title">
      <h2 id="next-title"><span class="rel">${relative(now.date, next.date)}</span><span class="date">${fmt(next.date)}</span></h2>
      <div class="pics n${infos.length}">${infos.map(([t, i]) => picture(t, i)).join('')}</div>
      <p class="until">朝7時ごろまでにごみステーションへ</p>
      <ul class="hows">${infos.map(([t, i]) => `<li><strong>${h(i.label)}</strong>${contents(t, i)}</li>`).join('')}</ul>
      ${todayTypes ? `<p class="today">今日は${todayTypes.map((t) => h(typeInfo(t, town.r, now.date).label)).join('、')}の日でした。</p>` : ''}
    </section>
    <section class="types" aria-labelledby="types-title">
      <h2 id="types-title">種類ごとの次の収集日</h2>
      <ul>${list.map(({ t, d, info }) => `<li><details><summary>${mark(t)}<span class="name">${h(info.label)}</span><span class="when">${d ? `${fmt(d)}<small>${relative(now.date, d)}</small>` : '予定なし'}</span></summary>${contents(t, info)}</details></li>`).join('')}</ul>
      <button type="button" class="primary" id="ics-open"${canExport ? '' : ' hidden'}>カレンダーに取り込む</button>
      ${change}
    </section>
    <section class="month" aria-labelledby="month-title" id="month"></section>`;
  month ??= now.date.slice(0, 7);
  renderMonth();
}

function renderMonth() {
  const el = $('month');
  if (!el) return;
  const first = `${month}-01`;
  const lead = new Date(first).getUTCDay();
  const shift = (n) => { const [y, m] = month.split('-').map(Number); return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7); };
  const prev = shift(-1), next = shift(1);
  const cells = [];
  for (let i = 0; i < lead; i++) cells.push('<td></td>');
  for (let d = first; d.startsWith(month); d = addDays(d, 1)) {
    const ts = days.get(d) ?? [];
    cells.push(`<td class="${d === now.date ? 'is-today' : ''}${d < now.date ? ' past' : ''}"${d === now.date ? ' aria-current="date"' : ''}><span class="num">${+d.slice(8)}</span>${ts.map((t) => `<span class="tag c-${t}">${TYPES[t].short}</span>`).join('')}</td>`);
  }
  while (cells.length % 7) cells.push('<td></td>');
  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(`<tr>${cells.slice(i, i + 7).join('')}</tr>`);
  el.innerHTML = `<div class="month-head">
      <button type="button" data-month="${prev}" ${prev < data.start.slice(0, 7) ? 'disabled' : ''}>前の月</button>
      <h2 id="month-title" aria-live="polite">${+month.slice(0, 4)}年${+month.slice(5)}月</h2>
      <button type="button" data-month="${next}" ${next > data.end.slice(0, 7) ? 'disabled' : ''}>次の月</button>
    </div>
    <table><thead><tr>${[...'日月火水木金土'].map((w) => `<th scope="col">${w}</th>`).join('')}</tr></thead><tbody>${weeks.join('')}</tbody></table>`;
}

// ---- 検索 ----
const LIMIT = 30;
function renderResults() {
  const q = $('q').value;
  const on = q.trim() !== '';
  const view = on ? null : currentList();
  $('clear').hidden = !on;
  $('results').hidden = !on && !view;
  $('home').hidden = on || !!view;
  document.querySelector('.browse-link').hidden = !!view;
  if ((!on && !view) || !data) return;
  now = nowJST();
  const region = town?.r ?? 'fm';
  if (view) { renderList(view, region); return; }
  const date = region === 'fm' ? now.date : '';
  const groups = group(search(data.items[region], q).map((i) => resolveItem(i, date)));
  if (!groups.length) {
    $('results').innerHTML = `<h2>「${h(q.trim())}」は見つかりません</h2>
      <p>別の呼び名で試すか、<a href="#list">品目の種類から探して</a>ください。<a href="https://www.city.fukui.lg.jp/kurasi/kankyo/bgomi/ai.html">市のAIチャット</a>でも質問できます。</p>`;
    return;
  }
  $('results').innerHTML = `<h2>${groups.length}件${town ? '' : '（福井・美山区域の分別）'}</h2>
    ${town ? '' : '<p>町名を選ぶと、次に出せる日も表示します。越廼・清水区域は分別が違います。<button type="button" class="link" data-town>町名を選ぶ</button></p>'}
    <ul class="hits">${groups.slice(0, LIMIT).map((g) => card(g, region, groups.length <= 2)).join('')}</ul>
    ${groups.length > LIMIT ? `<p>ほかに${groups.length - LIMIT}件あります。言葉を足して絞り込んでください。</p>` : ''}`;
}
function card({ name, rows }, region, open) {
  const from = firstUsable(now);
  const label = (c) => h(typeInfo(c, region, now.date).label);
  const body = rows.map((it) => {
    const info = typeInfo(it.c, region, now.date);
    const type = TYPES[it.c] ? it.c : info.via;
    const d = type && days.size ? nextOf(days, type, from, data.end) : null;
    const when = d ? `<span class="when">${it.c === 'small' ? '<small>ステーションなら</small>' : ''}${fmt(d)}<small>${relative(now.date, d)}</small></span>` : '';
    const later = it.state === 'upcoming' ? `<p class="later">2027年6月から「${h(typeInfo(it.x.c, 'ks', now.date).label)}」に変わる見込みです（先に始まった越廼・清水区域の分別による目安）。</p>`
      : it.state === 'changed' ? '<p class="later">2027年6月の変更後の分別です。越廼・清水区域の分別による目安なので、市の最新の検索帳も確認してください。</p>' : '';
    const variant = rows.length > 1 && variantName(it.n);
    return `<div class="row b-${colorOf(it.c)}">${variant ? `<p class="variant">${h(variant)}</p>` : ''}
      <div class="answer"><strong>${label(it.c)}</strong>${when}</div>${shortNote(it) ? `<p class="cond">${h(shortNote(it))}</p>` : ''}${later}</div>`;
  }).join('');
  const cats = [...new Set(rows.map((r) => r.c))];
  const hows = cats.map((c) => {
    const info = typeInfo(c, region, now.date);
    return `<p>${cats.length > 1 ? `<strong>${label(c)}</strong><br>` : ''}${h(info.how)}</p>${info.url ? `<p><a href="${h(info.url)}">${h(info.urlText)}</a></p>` : ''}${c === 'group' ? '' : placeLink(c)}`;
  }).join('');
  const url = rows.find((r) => r.u)?.u;
  return `<li class="hit"><h3>${h(name)}</h3>${body}${cats.includes('group') ? placeLink('group') : ''}
    <details${open ? ' open' : ''}><summary>出し方</summary>${hows}${url ? `<p><a href="${h(url)}">市の案内を見る</a></p>` : ''}</details></li>`;
}

// ---- 一覧（#list / #j-ジャンル / #c-区分 / #g-行） ----
function currentList() {
  const key = location.hash.slice(1);
  const [k, v] = key.split('-');
  if (key === 'list') return {};
  if (k === 'place' && (!v || PLACE_KINDS[v])) return { place: v || 'all' };
  if (k === 'c' && CATEGORIES.includes(v)) return { c: v };
  if (k === 'j' && Object.hasOwn(GENRES, v)) return { j: v };
  const g = k === 'g' && GYOS.find((x) => GYO_ID[x] === v);
  if (g) return { g };
  return null;
}
const GENRE_EX = {
  kitchen: '鍋、皿、はし、生ごみ', pack: 'びん、缶、トレー、空箱', appliance: '電池、電球、ドライヤー', furniture: 'ふとん、いす、カーテン',
  clothes: '服、靴、かばん、傘', clean: '歯ブラシ、スポンジ、薬', paper: '雑誌、ペン、はさみ', hobby: 'おもちゃ、CD、ボール',
  care: 'おむつ、ベビーカー、ねこ砂', house: '植木鉢、木くず、ホース', danger: 'ライター、スプレー缶、灯油',
};
const colorOf = (c) => (TYPES[c] ? c : typeInfo(c).color);
const regionNote = () => (town ? '' : '<p>福井・美山区域の分別です。越廼・清水区域は分別が違います。<button type="button" class="link" data-town>町名を選ぶ</button></p>');
function renderList(view, region) {
  const items = data.items[region], date = region === 'fm' ? now.date : '';
  const el = $('results');
  if (view.place) { renderPlaces(view.place === 'all' ? null : view.place); return; }
  const count = (by) => group(browse(items, by, date)).length;
  const label = (c) => h(typeInfo(c, region, now.date).label);
  if (!view.c && !view.g && !view.j) {
    el.innerHTML = `<p><a href="#">収集日に戻る</a></p><h2>品目の種類から探す</h2>${regionNote()}
      <ul class="genres">${Object.entries(GENRES).map(([j, name]) => `<li><a href="#j-${j}">${genreIcon(j)}<strong>${name}</strong><span>${GENRE_EX[j]}</span></a></li>`).join('')}</ul>
      <h2>ごみの分別から探す</h2>
      <ul class="cats">${CATEGORIES.map((c) => `<li><a href="#c-${c}">${mark(colorOf(c))}<span class="name">${label(c)}</span><small>${count({ c })}品目</small></a></li>`).join('')}</ul>
      <h2>自分で持ち込む</h2>
      <p class="after"><a href="#place">無料で持ち込める場所を見る</a></p>
      <h2>五十音から探す</h2>
      <ul class="gyos">${GYOS.map((g) => `<li><a href="#g-${GYO_ID[g]}">${g}行</a></li>`).join('')}</ul>`;
    return;
  }
  const list = browse(items, view, date);
  const info = view.c && typeInfo(view.c, region, now.date);
  const type = view.c && (TYPES[view.c] ? view.c : info.via);
  const d = type && days.size ? nextOf(days, type, firstUsable(now), data.end) : null;
  const line = (i, name) => `<div class="line">${name ? `<span class="what">${h(name)}</span>` : ''}${view.c ? '' : `<span class="cat">${mark(colorOf(i.c))}${label(i.c)}</span>`}
    ${shortNote(i) ? `<p>${h(shortNote(i))}</p>` : ''}${i.state === 'upcoming' ? `<p class="later">2027年6月から「${h(typeInfo(i.x.c, 'ks', now.date).label)}」に変わる見込み</p>` : ''}</div>`;
  const row = ({ name, rows }) => (rows.length === 1 ? `<li class="single">${line(rows[0], name)}</li>`
    : `<li><p class="what">${h(name)}</p>${rows.map((r) => line(r, variantName(r.n) || 'そのほか')).join('')}</li>`);
  // 分別ごとの一覧は、品目の種類で区切る
  const sections = view.c ? Object.entries(GENRES).map(([j, n]) => [j, n, browse(list, { j }, '')]).filter(([, , l]) => l.length) : [['', '', list]];
  const title = view.c ? h(info.label) : view.j ? GENRES[view.j] : `${view.g}行の品目`;
  el.innerHTML = `<p><a href="#list">一覧の選び直し</a></p>
    <h2 class="list-title">${view.c ? mark(colorOf(view.c)) : view.j ? genreIcon(view.j) : ''}${title}</h2>${regionNote()}
    ${view.c ? `<p>${d ? `<strong>次は${fmt(d)}、${relative(now.date, d)}です。</strong>` : ''}${h(info.how)}</p>${info.url ? `<p><a href="${h(info.url)}">${h(info.urlText)}</a></p>` : ''}` : ''}
    ${view.c ? placeLink(view.c) : ''}
    ${sections.length > 2 ? `<ul class="jump">${sections.map(([j, n]) => `<li><button type="button" data-jump="${j}">${genreIcon(j)}${n}</button></li>`).join('')}</ul>` : ''}
    ${sections.map(([j, n, l]) => `${n ? `<h3 id="sec-${j}" tabindex="-1">${genreIcon(j)}${n}</h3>` : ''}<ul class="items">${group(l).map(row).join('')}</ul>`).join('')}`;
}

// ---- 持ち込み先（#place / #place-種類） ----
function renderPlaces(kind) {
  const list = placesFor(kind);
  const item = (p) => `<li><h4>${h(p.name)}</h4>
    ${p.hours ? `<p>${h(p.hours)}</p>` : ''}
    ${p.group === 'paper' ? '' : `<p class="takes">${Object.entries(PLACE_KINDS).filter(([k]) => p.takes.includes(k)).map(([k, n]) => `<span class="c-${k}${k === kind ? ' on' : ''}">${n}</span>`).join('')}</p>`}
    <p class="links"><a href="${h(mapUrl(p))}">${h(p.addr)}の地図</a><a href="tel:${p.tel.replace(/-/g, '')}">${p.tel}</a>${p.group === 'paper' ? '' : `<a href="${h(p.url)}">市の案内ページ</a>`}${p.site ? `<a href="${h(p.site)}">会社のサイト</a>` : ''}</p></li>`;
  $('results').innerHTML = `<p><a href="#">収集日に戻る</a></p>
    <h2 class="list-title">${kind ? `${PLACE_KINDS[kind]}を持ち込める場所` : '無料で持ち込める場所'}</h2>
    <p>家庭から出たものに限ります。お店や会社のごみは持ち込めません。</p>
    <ul class="kinds"><li><a href="#place"${kind ? '' : ' aria-current="true"'}>すべて</a></li>${Object.entries(PLACE_KINDS).map(([k, n]) => `<li><a href="#place-${k}"${k === kind ? ' aria-current="true"' : ''}>${n}</a></li>`).join('')}</ul>
    ${kind === 'battery' ? `<p class="notice">膨らんだもの、壊れたものは、回収ボックスやコンテナに入れず、窓口で職員に直接渡してください。<a href="${GUIDES.battery}">電池類の出し方</a></p>` : ''}
    ${Object.entries(PLACE_GROUPS).map(([g, info]) => [g, info, list.filter((p) => p.group === g)]).filter(([, , l]) => l.length).map(([g, info, l]) => `<h3>${info.title}</h3>
      ${info.text ? `<p>${info.text}</p>` : ''}${g === 'paper' ? `<p><a href="${GUIDES.paper}">市の案内ページ（古紙のリサイクル）</a></p>` : ''}
      <ul class="places">${l.map(item).join('')}</ul>`).join('')}
    ${!kind || ['paper', 'can', 'pet', 'glass'].includes(kind) ? `<h3>スーパーやドラッグストア</h3><p>店頭で資源を回収している店もあります。品目は店によって違います。<a href="${GUIDES.shops}">市の一覧を見る（PDF、2024年9月時点）</a></p>` : ''}`;
}

// ---- 町名 ----
function renderTowns() {
  const q = fold($('town-q').value);
  const list = data.towns.filter((t) => !q || fold(t.n).includes(q) || t.k.startsWith(q) || fold(t.k).includes(q));
  if (q) list.sort((a, b) => (fold(b.n).startsWith(q) || b.k.startsWith(q)) - (fold(a.n).startsWith(q) || a.k.startsWith(q)));
  const btn = (t) => `<li><button type="button" data-pick="${data.towns.indexOf(t)}">${h(t.n)}</button></li>`;
  const el = $('town-list');
  if (!list.length) el.innerHTML = '<p>見つかりません。「町」や「丁目」を外して入力してください。</p>';
  else if (q) el.innerHTML = `<ul>${list.map(btn).join('')}</ul>`;
  else el.innerHTML = [...'あかさたなはまやらわ'].map((g) => [g, data.towns.filter((t) => t.g === g)]).filter(([, l]) => l.length)
    .map(([g, l]) => `<h3>${g}行</h3><ul>${l.map(btn).join('')}</ul>`).join('');
}
function openTowns() {
  if (!data) return;
  $('town-q').value = '';
  renderTowns();
  $('town-dialog').showModal();
  $('town-dialog').scrollTop = 0;
}
function setTown(t) {
  town = t;
  days = t ? decodeArea(data, t.a) : new Map();
  month = undefined;
  renderHome();
  renderResults();
}

// ---- カレンダー取り込み ----
const icsTypes = () => [...document.querySelectorAll('#ics-types input:checked')].map((i) => i.value);
function countICS() {
  const n = icsEvents(days, { from: addDays(nowJST().date, 1), types: icsTypes() }).length;
  $('ics-count').textContent = n ? `${fmt(addDays(nowJST().date, 1))}から${+data.end.slice(0, 4)}年${+data.end.slice(5, 7)}月まで、${n}日分を入れます。` : '取り込むごみを1つ以上選んでください。';
  $('ics-go').disabled = !n;
}
function openICS() {
  $('ics-types').innerHTML = IDS.map((t) => `<label><input type="checkbox" value="${t}" checked> ${mark(t)}${h(typeInfo(t, town.r, now.date).label)}</label>`).join('');
  countICS();
  $('ics-dialog').showModal();
}
async function exportICS() {
  const text = buildICS({
    days, area: town.a, region: town.r, town: town.n, from: addDays(nowJST().date, 1), types: icsTypes(),
    timing: new FormData($('ics-form')).get('timing'),
  });
  if (saver) {
    try { await saver.save({ filename: 'gomi-fukui.ics', data: text }); } catch (e) {
      if (e?.code !== 'declined') {
        openICS();
        $('ics-count').textContent = 'この端末のアプリでは保存できませんでした。ブラウザかパソコンで開くと保存できます。';
      }
    }
    return;
  }
  const file = new File([text], 'gomi-fukui.ics', { type: 'text/calendar' });
  // ホーム画面から開いたiPhoneではダウンロードできないため、共有シートで渡す
  if (navigator.standalone && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); } catch (e) { if (e.name !== 'AbortError') throw e; }
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
}

// ---- 操作 ----
// タイトル: 読み直さずに、検索も一覧も閉じて最初の画面に戻す
$('home-link').addEventListener('click', (e) => {
  if (e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  $('q').value = '';
  month = undefined;
  if (location.hash) history.pushState(null, '', location.pathname + location.search);
  if (data) { renderHome(); renderResults(); }
  window.scrollTo(0, 0);
});
window.addEventListener('popstate', renderResults);
document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.id === 'town-button' || 'town' in b.dataset) openTowns();
  else if (b.dataset.pick) {
    const t = data.towns[b.dataset.pick];
    store.set('town', t.n);
    $('town-dialog').close();
    setTown(t);
    window.scrollTo(0, 0);
  } else if ('close' in b.dataset) b.closest('dialog').close();
  else if (b.dataset.month) { month = b.dataset.month; renderMonth(); }
  else if (b.dataset.jump) { const t = $(`sec-${b.dataset.jump}`); t.scrollIntoView(); t.focus({ preventScroll: true }); }
  else if (b.id === 'ics-open') openICS();
  else if (b.id === 'clear') { $('q').value = ''; renderResults(); $('q').focus(); }
});
$('q').addEventListener('input', renderResults);
window.addEventListener('hashchange', () => { $('q').value = ''; renderResults(); window.scrollTo(0, 0); });
$('search-form').addEventListener('submit', (e) => { e.preventDefault(); $('q').blur(); });
$('town-q').addEventListener('input', renderTowns);
$('ics-form').addEventListener('change', countICS);
$('ics-form').addEventListener('submit', exportICS);
// 開いたまま日付が変わったときに備え、戻ってきたら描き直す
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || !data) return;
  const n = nowJST();
  if (n.date !== now.date || n.hour !== now.hour) { month = undefined; renderHome(); renderResults(); }
});

try {
  const r = await fetch('data/data.json');
  if (!r.ok) throw new Error(r.status);
  data = await r.json();
  const saved = store.get('town');
  setTown(data.towns.find((t) => t.n === saved) ?? null);
} catch (e) {
  console.error(e);
  $('home').innerHTML = '<section class="welcome"><h2>データを読み込めませんでした</h2><p>通信状況を確認して、ページを開き直してください。</p></section>';
}
if (onClaude) {
  window.claude.use('downloads').then((d) => {
    saver = d;
    canExport = !!d;
    const b = $('ics-open');
    if (b) b.hidden = !canExport;
  });
} else if ('serviceWorker' in navigator) {
  // 新しい版が届いたら一度だけ読み直す（入力中や選択中は次に開いたとき）
  const updating = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (updating && !$('q').value && !document.querySelector('dialog[open]')) location.reload();
  }, { once: true });
  navigator.serviceWorker.register('sw.js').catch((e) => console.warn('オフライン機能を使えません', e));
}
