# E-Hentai Ultimate Downloader

[简体中文](./README.md) | [English](./README.en.md) | **日本語** | [한국어](./README.ko.md)

E-Hentai / ExHentai のギャラリーを Zip にまとめてダウンロードするユーザースクリプト（Tampermonkey / Violentmonkey / GreaseMonkey / Safari Userscripts 対応）。

- **バージョン：** 2.0.38
- **スクリプトファイル：** [e-hentai-ultimate-downloader.user.js](./e-hentai-ultimate-downloader.user.js)
- **リポジトリ：** [yuxic9894/E-Hentai-Ultimate-Downloader](https://github.com/yuxic9894/E-Hentai-Ultimate-Downloader)

## 概要

E-Hentai / ExHentai のギャラリーページ、トップページ、一覧ページの右下にフローティングランチャーとパネルを表示します。ギャラリーをダウンロードリストに追加し、順番にダウンロードして Zip として保存できます。一覧ページでは個別のギャラリーまたはページ全体をまとめて追加できます。4 言語の UI、画像ビューア、アカウント状態バー、分割表示、ストリーミング保存に対応しています。詳細は [CHANGELOG.md](./CHANGELOG.md) をご覧ください。

## インストール

1. いずれかのユーザースクリプトマネージャーをインストールします：
   - [Tampermonkey](https://www.tampermonkey.net/)（Chrome / Edge / Firefox / Safari）
   - [Violentmonkey](https://violentmonkey.github.io/)（Chrome / Edge / Firefox）
   - GreaseMonkey（Firefox）
   - [Safari Userscripts](https://github.com/quoid/userscripts)（Safari）
2. スクリプトのインストール URL を開き、拡張機能の指示に従ってインストールを確認します：

   https://raw.githubusercontent.com/yuxic9894/E-Hentai-Ultimate-Downloader/main/e-hentai-ultimate-downloader.user.js

3. 任意の E-Hentai / ExHentai ページ（ギャラリーページ、トップページ、一覧ページ）を開くと、右下に「EH ダウンローダー」のランチャー / フローティングパネルが表示されます。

リポジトリの [e-hentai-ultimate-downloader.user.js](./e-hentai-ultimate-downloader.user.js) を拡張機能の管理ページにドラッグするか、拡張機能の「ユーティリティ → ファイルをインポート」からインポートすることもできます。

### Safari Userscripts に関する注意

- Safari Userscripts が提供する非同期の `GM.getValue` / `GM.setValue` / `GM.xmlHttpRequest` / `GM.info` を機能検出で利用し、`unsafeWindow` や同期の `GM_*` には依存しません。
- 拡張機能の設定で `e-hentai.org`、`*.e-hentai.org`、`exhentai.org`、`*.exhentai.org`、`hath.network`、`*.hath.network` および Tor onion サイトへのアクセスを許可してください。アップグレード後に読み込めない場合は再許可が必要です。
- `@connect` は上記の特定ドメインのみに限定され、任意のドメインへのクロスオリジンアクセスは要求しません。

## 機能

- **フローティングランチャーとパネル**：右下のランチャーにダウンロード進捗 / キュー / 失敗状態を表示し、クリックでパネルを展開します。タブは「現在のギャラリー / このページのギャラリー / ダウンロードリスト / 設定」の 4 つで、最初のタブはページ種別に応じて切り替わります。パネルの開閉・最小化・拡大状態はページをまたいで保持されます。
- **永続ダウンロードリスト**：リロード・ページ移動・タブ間で保持されます（最大 200 件）。開始 / 一時停止 / 再開 / リトライ / 削除 / 完了分をクリア / すべてクリアに対応。ステータス行にはカテゴリ、総ページ数、絞り込みページ数、推定コストを表示し、分割表示と項目ごとのインライン詳細にも対応します。
- **ページ範囲**：`-10`、`14-20`、`!8`、`30-40/2`、`70-` などの範囲とページ単位の除外に対応。選択はリスト項目ごとに保存され、選択したページのみをダウンロードし、推定コストも選択内容に追従します。
- **一覧ページ対応**：トップページ、検索、タグなどの一覧ページのサムネイル / 拡張 / コンパクト / ミニマル表示に「＋」、目アイコンのビューアボタン、「このページをすべて追加」を挿入します。目アイコンをクリックするとビューアが開き、「このページのギャラリー」が表示中の項目全体を中央に合わせてスムーズにスクロールします（先頭・末尾の項目は範囲を超えず端で止まります）。
- **サムネイルとページ分割先読み**：CSS スプライトの表紙とページサムネイルを解析して表示枠に合わせて拡大縮小します。大きなギャラリーでは現在のページを先に読み込み、2 秒間隔で次のページを先読みし、ページ移動やジャンプ時には必要に応じて読み込みます。
- **画像ビューア**：サムネイルまたは一覧ページの目アイコンから全画面ビューアを開けます。3 つのモード（サムネイル / 1280x 縮小画像 / 原画像）、下部のフィルムストリップ、ギャラリー切り替え（`↑/↓` とフィルムストリップの表紙）、前後 1〜10 枚のプリロード（既定 5 枚）、原画像用の 40 件 / 100 MB LRU キャッシュを備えます。
- **アカウント状態バー**：画像クォータ、IP ステータス、キャッシュ更新時刻を表示し、手動更新も可能です。既定では展開され、5 秒後に自動で折りたたまれ、タブバー右側のステータスボタンから再度展開できます。
- **Zip ダウンロード**：全画像または選択画像を並列ダウンロードして Zip にまとめます。ページは到着順に STORE Zip へストリーミング書き込みされ（ピークメモリ約 1×、JSZip による全体コピーなし）、1 つの Zip の安全なしきい値（既定 768 MB、デバイスメモリに応じて調整）を超える場合は `名前.part1.zip`、`名前.part2.zip`… に自動分割して保存後に順次解放します。Blob 出力と File System Access によるストリーミング保存に対応し（圧縮レベル > 0 ではバッチごとに JSZip DEFLATE を使用）、手動での分割は不要です。
- **並列数とリトライ**：同時ダウンロード数、タイムアウト、低速時の中止、リトライ回数を設定できます。失敗したページは自動でリトライし、ネットワークエラー時はノードを再取得します。
- **番号付けと命名**：画像に番号を付与し区切り文字を設定できます。フォルダ名と Zip ファイル名は `{gid}`、`{token}`、`{title}`、`{subtitle}`、`{category}`、`{uploader}` に対応し、既定のテンプレートは `{subtitle} ` です。
- **進捗と復旧**：進捗、速度、ダウンロード済みサイズ、成功 / 失敗 / 待機の件数、ページごとの一覧を表示します。一時停止 / 再開、キャンセル時のダウンロード済み画像の保存、失敗ページのリトライ、単一画像の中止に対応します。
- **設定と言語**：並列数、タイムアウト、リトライ、番号付け、命名、圧縮レベル、ストリーミング保存、テーマ、言語、ビューア、画像のダウンロード方法などの設定は変更後すぐに自動保存されます。表示言語は「自動（ブラウザに追従）/ 简体中文 / English / 日本語 / 한국어」に対応します。
- **テーマと互換性**：ライト / ダーク / システム追従のテーマと Shadow DOM によるスタイル分離。Tampermonkey / Violentmonkey / GreaseMonkey / Safari Userscripts で動作します。

## 開発

Node.js が必要です（CI は Node 24 を使用）。

```bash
npm install
npm run build   # esbuild で e-hentai-ultimate-downloader.user.js を生成
npm test        # Vitest（jsdom）
npm run lint    # ESLint
npm run check   # lint + test + build + メタデータ検証 + ビルド成果物の一致確認
```

- ビルド成果物は `esbuild.config.mjs` が `src/main.js` からバンドルし、メタデータは `src/meta.js`、JSZip 3.10.2 は npm 依存から同梱されます。成果物は手で編集せず、ソース変更後に `npm run build` を実行して成果物をコミットしてください。
- `npm run check` は `scripts/check-userscript.mjs` を実行し、メタデータとビルド成果物の一致を検証します。

### プロジェクト構成

```text
src/
  meta.js              ユーザースクリプトのメタデータブロック
  main.js              エントリーポイント、ページ判定、キューの編成
  core/                解析、スケジューリング、ネットワーク、Zip / ストリーミング保存、ダウンロードリスト、設定、命名など
  ui/                  Shadow DOM パネル、一覧ページ注入、ビューア、サムネイル、スタイル
  i18n/                zh-CN / en / ja / ko 言語テーブル
  vendor/              Tampermonkey リクエストパッチ
tests/                 Vitest（jsdom）の単体テストとスモークテスト
scripts/               check-userscript.mjs メタデータ検証
```

## 謝辞

- 機能の参考：[ccloli/E-Hentai-Downloader](https://github.com/ccloli/E-Hentai-Downloader)、原作者 [864907600cc](https://github.com/ccloli)。
- [JSZip](https://github.com/Stuk/jszip) v3.10.2 を同梱。ファイル保存にはネイティブの Blob ダウンロードと File System Access API を使用しています。
- ダウンロードパネルの一部は [JingJang/E-Hentai-Downloader](https://github.com/JingJang/E-Hentai-Downloader) を参考にしています。

## ライセンス

本プロジェクトは [GPL-3.0](./LICENSE) ライセンスです。全文は [LICENSE](./LICENSE) をご覧ください。

本スクリプトは GPL-3.0 作品の派生版であるため、再配布や改変の際は GPL-3.0 ライセンスと原作者のクレジットを保持してください。
