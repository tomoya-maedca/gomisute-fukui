// 持ち込み先。市の資料から手で写しているので、年度替わりに見直す（確認日: 2027-01-01）
// 資料: わけるば syusigen.html（2026-04-01更新）、古紙 kosi-mochikomi3.html、令和8年度早見表、令和8年4月の古紙業者名簿、電池 p021527.html
const CITY = 'https://www.city.fukui.lg.jp/kurasi/kankyo';
export const PLACE_KINDS = { paper: '古紙', can: '空き缶', glass: '空きびん', pet: 'ペットボトル', battery: '電池類', lamp: '蛍光灯', plastic: 'プラスチック製容器包装' };
export const GUIDES = {
  wakeruba: `${CITY}/gomimochikomi/syusigen.html`,
  paper: `${CITY}/gomimochikomi/kosi-mochikomi3.html`,
  battery: `${CITY}/kgomi/p021527.html`,
  shops: `${CITY}/gomimochikomi/kosi-mochikomi3_d/fil/meibo.pdf`,
};
const ALL = ['paper', 'can', 'glass', 'pet'];
const CLOSED = '祝日・年末年始は休み';
export const PLACES = [
  { group: 'wakeruba', name: '収集資源センター', addr: '福井市南江守町2-1', tel: '0776-35-0052', hours: `平日と第2日曜 8:30〜12:00、13:00〜17:00（${CLOSED}）`, takes: [...ALL, 'battery', 'lamp'], url: GUIDES.wakeruba },
  { group: 'wakeruba', name: 'クリーンセンター', addr: '福井市寮町50-41', tel: '0776-53-8999', hours: `平日と第2日曜 8:30〜17:00（${CLOSED}）`, takes: [...ALL, 'battery', 'lamp'], url: `${CITY}/gomimochikomi/p021697.html` },
  { group: 'wakeruba', name: '福井環境事業 二日市リサイクルセンター', addr: '福井市二日市町19-8', tel: '0776-55-3500', hours: `平日 8:30〜17:00（${CLOSED}）`, takes: [...ALL, 'lamp', 'plastic'], url: GUIDES.wakeruba },
  { group: 'wakeruba', name: '増田喜 福井営業所', addr: '福井市西開発4丁目621', tel: '0776-57-0545', hours: `平日 8:00〜17:00（${CLOSED}）`, takes: ALL, url: GUIDES.wakeruba, site: 'http://www.masudaki.co.jp/' },
  ...[
    ['浅井幸商店', '照手3丁目6-3', '23-3894'], ['増田喜 本社', '乾徳2丁目6-6', '27-2169', 'http://www.masudaki.co.jp/'],
    ['清水勉商店（二の宮）', '二の宮4丁目17-17', '24-6124', 'https://s-tsutomu.com/'], ['福多商店', '灯明寺3丁目205', '24-3948'],
    ['三田村商店', '志比口3丁目2-25', '54-6171'], ['藤井商店', '勝見1丁目8-15', '22-6115'],
    ['清水勉商店（エコ成和）', '和田東1丁目1506', '24-6124', 'https://s-tsutomu.com/'], ['江前', '西開発4丁目1022', '52-1228'],
    ['小山屋', '西木田1丁目13-5', '36-1058'], ['山形商店', '花堂東1丁目32-15', '36-0249'], ['森原商店', '花堂東1丁目803', '63-5496'],
    ['十郎商店', '有楽町11-4', '34-3518'], ['川道商店', '門前2丁目805', '36-8083'], ['清水紙料', '門前1丁目1605', '35-3455', 'https://www.eco-shimizu.co.jp/'],
    ['村井隆商店', '若栄町902', '52-5222'], ['柳京征商店', '下森田町2-19', '56-0192'], ['大橋商店', '永平寺町松岡葵1丁目96', '61-0473'],
  ].map(([name, addr, tel, site]) => ({ group: 'paper', name, addr: addr.startsWith('永平寺') ? addr : `福井市${addr}`, tel: `0776-${tel}`, takes: ['paper'], url: GUIDES.paper, site })),
  ...[['美山連絡所', '美山町7-1', '90-1111'], ['越廼連絡所', '茱崎町1-68', '89-2111'], ['清水連絡所', '風巻町28-8-1', '98-2001']]
    .map(([name, addr, tel]) => ({ group: 'office', name, addr: `福井市${addr}`, tel: `0776-${tel}`, takes: ['paper', 'battery'], hours: '電池類は平日 8:30〜17:15（祝日・年末年始は休み）。古紙の受付時間は電話で確認', url: GUIDES.paper })),
  { group: 'office', name: '福井市役所', addr: '福井市大手3丁目10-1', tel: '0776-20-5111', takes: ['battery'], hours: '平日 8:30〜17:15（祝日・年末年始は休み）', url: GUIDES.battery },
];
export const PLACE_GROUPS = {
  wakeruba: { title: '市の回収拠点「わけるば」', text: '缶やびんなどの資源を、まとめて無料で持ち込めます。' },
  paper: { title: '古紙業者', text: '新聞、チラシ、雑誌、本、ダンボール、紙パックを無料で引き取ります。受付日時は店ごとに違うので、行く前に電話で確かめてください。' },
  office: { title: '市役所・連絡所', text: '' },
};
export const placesFor = (kind) => PLACES.filter((p) => !kind || p.takes.includes(kind));
// ごみの区分 → 持ち込み先の種類
export const placeKind = (c) => (c === 'group' ? 'paper' : PLACE_KINDS[c] ? c : null);
export const mapUrl = (p) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${p.addr} ${p.name.replace(/（.*/, '')}`)}`;
