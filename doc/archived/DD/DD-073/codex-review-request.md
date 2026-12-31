# Codexレビュー依頼: DD-073（行番号の列を隠す）

## 背景

`c:\repo\spreadjs` は業務Webアプリへ組み込むTypeScript製スプレッドシート型入力基盤（Canvas グリッド・日本語 IME を壊さない常駐 textarea・サーバー主導の共同編集）。1 か月の 31 日を横に送らずに見せたい表のため、左端の行番号の列（52px 固定）を列ごと無くす mount オプション `rowHeaders: false` を足した。

DD 本文: `doc/DD/DD-073_行番号の列を隠す.md`（論点表と決定事項）。手引き: `doc/quick-start.md` の「行番号の列を隠す」。仕様は確定済みで、本レビューの対象は**実装が決定事項どおり正しく作られているか**。

## レビュー対象差分

未コミットの変更すべて（DD 文書・`DD-INDEX.md`・本依頼書は対象外）。

## 決定事項（要点）

1. `rowHeaders?: boolean`（既定 `true`）。`false` のときだけ隠す。省略・`true` の表は見え方も座標も変えない
2. mount 時固定・両モード共通・view-local。React は値が変われば開き直す（省略と `true` の間では開き直さない）
3. 幅を 0 として、これまでと同じ座標計算に通す（描かずに幅だけ残すことはしない）
4. 隠した表では行の高さのドラッグはできない（つかむ所が行番号の列にしかない）。`rowHeights` と自動の行高は効く
5. 列の見出し（上の帯）は残す。マス自身の左の罫線（x=0 の 1 device px）は残し、行番号の列との境界線（見出しから下まで通る線）だけを描かない。セルの背景は罫線の内側から塗るので、マスの罫線まで消すと白い筋が残るため

## 実装の要点

- `packages/grid/src/mount-controller.ts`: 幅を 1 か所で決め（`false` なら 0、ほかは `HEADER_WIDTH`）、`headerHeight` と同じように各部品へ渡す
- `packages/grid/src/mount/` の `render.ts`・`pointer.ts`・`editor-wiring.ts`・`base-layer-options.ts`: 定数 `HEADER_WIDTH` の代わりに渡された幅を使う
- `packages/render/src/header-layer.ts`: 幅 0 では番号・左上の角・境界線を描かずに返る
- `packages/react/src/index.ts`: prop・識別（`?? true`）・写像
- テスト: render `row-headers.dd073.test.ts`・grid `resize-interaction.test.ts`・react `nanairo-sheet-view.dd054.test.ts`・E2E `apps/playground/e2e/row-headers.spec.ts`

## 評価基準（この観点で見てほしい）

1. **幅 0 が通らない経路（最重要）**: 幅 52 を前提にした計算が残っていないか（描画・当たり判定・編集欄の位置・候補欄と日付の位置・`ensureCellVisible`・自動の列幅・横に送れる幅・在席者の枠・検査用の口）。0 除算・負の幅・空の clip
2. **左端の境目**: x=0 で起きるクリック・ドラッグ・ホバー・列幅のつまみ、選択枠・指定罫線（最初の列の左の線）・状態表示の枠・結合が欠けたりずれたりしないか
3. **既定の表への影響**: 省略・`true` の表の描画・座標・React の開き直しが変わっていないか
4. **`header-layer.ts` の途中で返る書き方**: canvas の状態（save/restore・clip・fillStyle など）が後の描画（指定罫線・見出し下端の線・overlay）に漏れないか
5. **テストの不足**: 壊れても気づかない経路があるか

## 対象外

- 仕様の当否（設定の名前、幅を数で指定できるようにするか、実行中の切り替え、列の見出しを隠すこと）
- 今回の差分に関係のない既存の不具合
- 配布（版上げ・pack）。このあと別に行う

## 出力形式

指摘ごとに「重要度（P1/P2/P3）・ファイルと行・何が起きるか（具体的な条件）・直し方」。指摘が無ければ「指摘なし」と書く。
