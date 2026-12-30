# CLAUDE.md

このリポジトリは、画像生成AI向けのプロンプトを組み立てる静的サイトです。
GitHub Pages で公開しています: https://minoru65-spec.github.io/yokai-generator/

ユーザーとのやり取りは日本語で行ってください。

## ページ

| ページ | URL | 内容 |
| --- | --- | --- |
| 妖怪創造 GENERATOR | `/` (`index.html`) | 素材を組み合わせ、ChatGPT 用の指示文と Midjourney 用（パラメーター付き）・Higgsfield 用の簡易プロンプトを作る |
| 空間ロケハン | `/landscape/` (`landscape/index.html`) | 時代・場所・小物・画風などから、風景・建物・静物（デッサン用を含む）のプロンプトを作る |

## ファイル構成

```
index.html              妖怪ジェネレーターの画面（HTMLのみ）
landscape/index.html    空間ロケハンの画面（HTMLのみ）
css/yokai.css           妖怪ジェネレーターの見た目
css/landscape.css       空間ロケハンの見た目
js/yokai-data.js        妖怪ジェネレーターの選択肢データ   ← 選択肢の追加・変更はここ
js/yokai-app.js         妖怪ジェネレーターの処理とプロンプト組み立て
js/landscape-data.js    空間ロケハンの選択肢データ         ← 選択肢の追加・変更はここ
js/landscape-place-data.js  空間ロケハンの建造物（グレード、外観・エントランス・内観）
js/landscape-prop-data.js   空間ロケハンの味付け（小物・動植物など）と静物・デッサン
js/landscape-app.js     空間ロケハンの処理とプロンプト組み立て
tests/smoke.mjs         動作確認テスト
```

## 方針（守ること）

- **JSON は使わない。** 選択肢データは `js/*-data.js` の JavaScript の中に書く。JSON のデータファイル、`package.json` などの JSON 設定ファイル、JSON の入出力機能（履歴のバックアップ・読み込みなど）は追加しない。
- **ビルド不要の素の HTML / CSS / JavaScript のまま保つ。** フレームワーク、バンドラー、npm 依存を本体に入れない。外部ライブラリの読み込みもしない。
- スクリプトは `<script defer>` の通常スクリプト（ES Modules ではない）。`index.html` をダブルクリックで開いても動くようにするため。`*-data.js` → `*-app.js` の順で読み込み、data で定義した `const` を app から直接参照している。
- AI や API への自動送信はしない（コピーして各サービスに貼り付ける設計）。
- 画面の文言・コメントは日本語。プロンプト本文（英語部分）は英語。
- 履歴はブラウザの localStorage（キー `yokai-generator-history-v1`）にだけ保存する。保存形式を変えると既存ユーザーの履歴が読めなくなるので、`validRecord` と合わせて慎重に扱う。

## よくある変更

### 妖怪ジェネレーターに選択肢を追加する

`js/yokai-data.js` の該当項目に `['日本語の表示名', 'English prompt text']` を1行追加するだけです。

- `materialFields` … 基本属性A／B、身体構造、材質・質感、特殊能力、出現場所、造形コンセプト（この順番はコードの番号 0〜6 に対応するので並べ替えない）
- 画面は 01〜08 のカテゴリー（`index.html` の `<details class="fold">`）に分けて開閉する。素材をどこに置くかは `data-fields` の番号で決まる（0〜6 は `materialFields`、7・8 は動物・昆虫A／B、9 は特長的形状）。閉じた見出しには選んだ内容が出る（`showPicked`）
- `multiple: true` を付けた項目（材質・質感、特長的形状）は複数選択になる。履歴には「、」でつないで保存するので、日本語名に「、」を使わない
- `animalMotifs` … 動物・昆虫A／B 共通
- `visualStyles` … 画風（2Dアニメなど）。造形コンセプトの末尾に自動で並ぶ
- 特殊能力 … 3つ目に「特殊能力の全身画像」で描く場面の英語も書く
- `shapeField`・`shapeRatios` … 特長的形状と割合。基本属性や身体構造など、ほかの項目にあるものは入れない（歯車・輪など）。割合は `index.html` の `#shapeRatio` と両方を直す。履歴では `values` の最後（番号 9）に入る
- `movedToAnimals` … 基本属性から動物・昆虫へ移した選択肢。古い履歴の復元に使う
- 「特殊能力の全身画像」… 設定シートのときだけ選べる、別の画像用プロンプト。見た目・画風・背景は設定シートの画像に任せ、能力の場面だけを書く
- `sheetThreat` … 設定シートの威嚇の表情。画面の自由入力 `#turnThreat` は設定シートと動画の両方に使う
- `sheetViews`・`sheetBackgrounds` … 「キャラクター設定シート」ボタンで並べる絵と背景。背景は `index.html` の `#sheetBackground` と両方を直す
- `sheetConflicts` … 設定シートがオンの間、矛盾するためグレー表示にして使わない項目
- `turnaround` … 設定シートのときだけ選べる「360°ターンアラウンド」（Higgsfield 用の動画）のモデル・画質・威嚇の表情。見た目や背景は設定シートの画像に任せ、動画のプロンプトには書かない。モデルは `index.html` の `#turnModel` と両方を直す
- 同じ項目内で日本語の表示名が重複しないこと（選択の値として使っているため）
- 体の大きさ・背景・構図・Midjourney のモデル／プリセットは、`index.html` の `<select>` の選択肢と `js/yokai-data.js` の両方を直す。データ側のコメントに対応関係を書いてある

### 空間ロケハンに選択肢を追加する

`js/landscape-data.js` の `fields` の該当項目に追加します。各選択肢は `[日本語の表示名, 英語プロンプト, 日本語の説明, ...補足]` です。
補足は項目によって意味が異なります（例: 仕上がりの4番目 `'mono'` `'cmyk'` `'duotone'` は処理の切り替え、パレットの4・5番目は図の空と地面の色、余白の位置の4番目は図の配置クラス）。既存の行に合わせて書いてください。各項目の先頭の選択肢が初期値です。

- **場所** … `placeGroups` に追加し、`js/landscape-prop-data.js` の `placeProps` に味付けの候補を書く。建造物なら `js/landscape-place-data.js` の `buildings` にグレードと範囲も書く。年代やエリアが限られる場所は `placeRules` に条件を書く
- **味付け**（アイテム、小物・置物、設置物、動物、植物） … `props` に1行追加し、出したい場所の `placeProps` に名前を足す
- **場所に加える建造物**（時計台など。「舞台」に表示） … `props` の `建造物` に1行追加し、出したい場所の `placeStructures` に名前を足す。場所を増やしたら `placeStructures` にも候補を書く
- **静物のモチーフ** … `motifs`。相性のよい組み合わせは `stillSets`
- 年代・エリア・季節・グレードなどの「条件」の記号は、`js/landscape-place-data.js` と `js/landscape-prop-data.js` の冒頭のコメントを参照

Claude の Artifact にも同じ内容を公開しています（空間ロケハン）。`css/landscape.css`、`landscape/index.html` の `<main>`、`js/landscape-*.js` を1つの HTML にまとめたもので、こちらを直したら Artifact も更新してください。

## 動作確認

変更後は必ず次を実行してください。

```sh
node tests/smoke.mjs
```

Playwright（Chromium 付き）が必要です。入っていない環境では、`npm install --no-save playwright && npx playwright install chromium` で一時的に入れてから実行します（`package.json` は作らない）。

テストは両ページを開いて、スクリプトのエラー、データの重複や不足、プロンプト生成、ランダム生成、まるっと生成の矛盾、履歴の保存を確認します。
画面の見た目を変えたときは、ブラウザで `index.html` と `landscape/index.html` を開いて、PC幅とスマホ幅（約390px）の両方で崩れがないか確認してください。

## 公開（デプロイ）

`main` ブランチがそのまま GitHub Pages で公開されます。ビルド手順はありません。

1. 作業用ブランチを作って変更する
2. `node tests/smoke.mjs` が通ることを確認する
3. プルリクエストを作り、内容を確認してから `main` にマージする（`main` へ直接 push しない）
4. マージ後、数分で公開サイトに反映される
