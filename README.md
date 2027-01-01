# ごみすて福井

**https://tomoya-maedca.github.io/gomisute-fukui/**

福井市のごみ収集日と分別を、町名と品目から調べるWebアプリ（PWA）。サーバー処理はなく、`public/` をそのまま静的ホスティングに置けば動く。

```
npm run dev      # http://localhost:8123
npm test
npm run update   # 公開データの取得 → 変換 → テスト（Poppler の pdftotext が必要）
```

`public/` の中身を変えたら `npm run build` を実行する（`sw.js` のキャッシュ名が更新され、利用者の端末に新しい版が届く）。

`main` に push すると、GitHub Actions がテストを通してから GitHub Pages に反映する。

個人が作った非公式のアプリで、福井市・福井県とは関係がない。

## データ

| 内容 | 元データ |
|---|---|
| 収集日 | 福井市の地区別カレンダーPDF。A4版とA3版を別々に読み、一致しなければビルドが失敗する |
| 町名 | 福井県オープンデータCSV＋市の町名索引。食い違うときは市を優先 |
| 分別 | 福井県オープンデータCSV。市の検索帳PDFと照合し、違いは `scripts/overrides.mjs` で補正 |

- 検索帳で呼び名や語順を変えて重複している品目の統合と、「台所」「家電」などのジャンルは `scripts/genres.mjs` で決めている（市の資料にはない独自の分け方）。新しい品目が増えて割り当てが漏れると、ビルドが失敗して知らせる。
- 美山（m1・m2）のカレンダーには「電池類」の記載がないため、早見表に従い「びん」と同じ日にしている。
- A9の令和9年度カレンダーは、市のページのリンクが令和8年度を指しているため、`scripts/fetch.mjs` で差し替えている。

収集日は福井市のごみ収集カレンダー（[CC BY-SA](https://www.city.fukui.lg.jp/sisei/kohou/hp/site-p.html)）、町名と分別は[福井県オープンデータ](https://www.pref.fukui.lg.jp/doc/dx-suishin/opendata/list_ct.html)（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ja)）を加工したもの。

## 更新が必要な時期

- **2027年6月まで**: 福井・美山区域がプラスチック資源に切り替わる。現在の変更後の分別は、越廼・清水区域からの推定。新しい検索帳が公開されたら `npm run update` で照合する。
- **毎年12月以降**: 次年度のカレンダーが公開されたら `npm run update`。`test/calendar.test.mjs` の祝日一覧も足す。

## Claudeのアーティファクト

`public/` のうち `sw.js`・`manifest.webmanifest`・PNGアイコン以外を載せている。同じコードが両方で動き、Claude上ではオフライン機能を使わず、カレンダーの保存に `downloads` 機能を使う。`public/` を更新しても自動では反映されないので、載せ直しが必要。
