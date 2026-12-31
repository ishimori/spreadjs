# CHANGELOG — @nanairo-sheet Alpha

`@nanairo-sheet/*`（Facade `grid` / `react` / `server-hono` と内部 package）の変更履歴。

## 運用ルール（S1-5・ADR-0015 D1）

- **成熟度**: Stage 1 は **Experimental `0.x`**。Facade（`grid` / `server-hono`）だけが consumer 公開面。長期後方互換は**非保証**。
- **破壊的変更**: `0.x` では破壊的変更を許すが、**必ず本 CHANGELOG に記録**する（サイレント破壊の禁止）。「破壊的変更」節に列挙する。
- **バージョン検出**: package 版（現行 `0.1.0-alpha.29`）と API 版（`GRID_API_VERSION` / `SERVER_HONO_API_VERSION` = `0.1.0-experimental`）の
  両方で検出可能にする。**API 版は公開シグネチャの契約版**、**package 版は配布物の版**で、対応を本 CHANGELOG に記録する。
- **配布**: pack tarball closure 方式（決定事項A・ADR-0015）。`scripts/release/build-release.sh` が 10 tarball＋manifest（版数・sha256・
  生成コミット・channel）を生成する。channel は `alpha`（registry 非経由のため dist-tag 相当を manifest 表記で代替）。

| package 版 | channel | API 版（grid / server-hono） | 備考 |
|---|---|---|---|
| `0.1.0-alpha.29` | `alpha` | `0.1.0-experimental` | DD-075。選んだマスがスクロールで隠れると、表が戻り、キー操作が効かなくなる問題を修正。公開 API は変わらない |
| `0.1.0-alpha.28` | `alpha` | `0.1.0-experimental` | DD-074。表示スケールが 100% を超えたときに、色のついたマスの罫線が薄くなる・にじむ問題を修正。公開 API は変わらない |
| `0.1.0-alpha.27` | `alpha` | `0.1.0-experimental` | DD-073（cocomicare-shift）。左端の行番号の列を隠す設定 `rowHeaders`（既定 `true`）。プロトコルは変わらない |
| `0.1.0-alpha.26` | `alpha` | `0.1.0-experimental` | DD-072（cocomicare-shift）。表の文字を同じ画面の DOM の文字と同じ描き方（Windows では ClearType）にする。公開 API・プロトコルは変わらない |
| `0.1.0-alpha.25` | `alpha` | `0.1.0-experimental` | DD-070-10。入力の確定・貼り付け・Undo・行の操作が表の大きさに比例しなくなった（180 列 × 50,000 行で 1 セルの確定 約 1.6 秒 → 約 3 ms）。公開 API・プロトコルは変わらない |
| `0.1.0-alpha.24` | `alpha` | `0.1.0-experimental` | DD-070（RM Database の一覧・登録画面）。選択の通知・Ctrl+D／Ctrl+R・数値の列・`getRows`・見出しの印・見せる列の切り替え・見せる行と並び（並べ替え・絞り込みの反映）。プロトコルの welcome に任意の `bootstrapFollows` |
| `0.1.0-alpha.23` | `alpha` | `0.1.0-experimental` | DD-069（広島 計画策定 K8・K11）。セルごとの背景色（`cellBackgrounds`・`setCellBackgrounds`）と読むだけのセルへの入力の通知（`edit-blocked`・`cells-skipped`） |
| `0.1.0-alpha.22` | `alpha` | `0.1.0-experimental` | DD-068。見出しの下端を見出しの文字色の 3px の実線で区切る |
| `0.1.0-alpha.21` | `alpha` | `0.1.0-experimental` | DD-067。列の縦罫線を見出しにも描く（0 行でも） |
| `0.1.0-alpha.20` | `alpha` | `0.1.0-experimental` | DD-066。結合セルの二重の選択枠と固定帯へのはみ出しを修正。DD-065 の内部構造整理を同梱 |
| `0.1.0-alpha.19` | `alpha` | `0.1.0-experimental` | DD-064（広島 計画策定 K1〜K4）。セルの結合（`mergedCells`・`setMergedCells`）と 2 段の見出し（`columnGroups`） |
| `0.1.0-alpha.18` | `alpha` | `0.1.0-experimental` | nanairoware3 DD-243-10。選択式列に任意の検索入力（部分一致）を追加 |
| `0.1.0-alpha.17` | `alpha` | `0.1.0-experimental` | nanairoware3 DD-243-10。Canvas・編集欄の文字と罫線の外観設定 |
| `0.1.0-alpha.16` | `alpha` | `0.1.0-experimental` | DD-061・DD-062・DD-063（DD-060 の範囲外の対応）。状態表示の色、共同編集モードの `setCellStatus`、確定前の検証 `validateCell` |
| `0.1.0-alpha.15` | `alpha` | `0.1.0-experimental` | DD-059・DD-060（OFIC O1・O2）。負の数の表示書式（括弧・▲・赤字）、セルの状態表示（`cellStatus`） |
| `0.1.0-alpha.14` | `alpha` | `0.1.0-experimental` | DD-058（広島空港 H15）。高DPIでのCanvasのにじみ・配置移動とDPR単独変更への追従 |
| `0.1.0-alpha.13` | `alpha` | `0.1.0-experimental` | DD-057（広島空港 H14）。候補のみの選択式列で打った文字を前方一致の候補選択に使う |
| `0.1.0-alpha.12` | `alpha` | `0.1.0-experimental` | DD-056-3（広島空港 H13）。実行中の文書追加・撤去、受理済み操作と snapshot の終了待機 |
| `0.1.0-alpha.11` | `alpha` | `0.1.0-experimental` | DD-056-1・2（広島空港 H11・H12）。操作ごとの認可、読み取り専用の実行時切替・送り切り |
| `0.1.0-alpha.10` | `alpha` | `0.1.0-experimental` | DD-055（ReadyCrew RC16・RC17）。候補欄（選択式・日付）を可視域に収める・高い行の編集欄がセル全体を覆う |
| `0.1.0-alpha.9` | `alpha` | `0.1.0-experimental` | DD-054（ReadyCrew RC15）。React Facade へ `stringColumns`・`rowOperations`・`ref.setRows` を写す（alpha.8 の写像漏れ） |
| `0.1.0-alpha.8` | `alpha` | `0.1.0-experimental` | DD-052-1〜5（ReadyCrew RC1・2・3・4・5・6・12・13・14）・DD-053（広島空港H10）。長文セル編集・型保持列・セル単位readOnly/行操作無効化・setRows・見出しクリック/ホバー通知・参加者一覧の join 時点反映 |
| `0.1.0-alpha.7` | `alpha` | `0.1.0-experimental` | DD-050。厳格な consumer 設定（`exactOptionalPropertyTypes`・`noUncheckedIndexedAccess`）での型エラーを修正 |
| `0.1.0-alpha.6` | `alpha` | `0.1.0-experimental` | DD-049。server-hono `onAccepted`・grid `remote-change` / `presence` / `presences()`・React 写像 |
| `0.1.0-alpha.5` | `alpha` | `0.1.0-experimental` | DD-048。点線・破線と defaultRowBorder |
| `0.1.0-alpha.4` | `alpha` | `0.1.0-experimental` | DD-047。行列罫線 rowBorders / columnBorders |
| `0.1.0-alpha.3` | `alpha` | `0.1.0-experimental` | DD-046。セル移動先のスクロールバー遮蔽を修正 |
| `0.1.0-alpha.2` | `alpha` | `0.1.0-experimental` | DD-045。行単位の静的背景色 `rowBackgrounds` |
| `0.1.0-alpha.1` | `alpha` | `0.1.0-experimental` | DD-018以降〜DD-044。Reactを含む10 package配布セット・pack同梱物健全化 |
| `0.1.0-alpha.0` | `alpha` | `0.1.0-experimental` | 初回 Alpha 配布（DD-017） |

## [Unreleased]

## [0.1.0-alpha.29] - 2026-12-31

DD-075（選んだマスが隠れたときの表の位置とキー操作）。

### Fixed

- **選んだマスがスクロールで隠れると、表が戻り、キー操作が効かなくなる問題（grid・DD-075）**: 横でも縦でも、選んだマスが隠れた瞬間に
  表が 1 回だけそのマスの見える所まで戻り、その後は矢印・文字・コピーが届かなかった。隠れても表は送った位置のままで、続けて打てる
  ようにした（矢印と文字は、選んだマスが見える所へ戻って効く。コピーは表を動かさない）。Shift＋矢印で 1 画面より大きく選べるように
  なった。編集中のマスが隠れたら確定する動きは変わらない
- **選んだマスを隠したまま、見出しや表の外をクリックしても表が動かない（grid・DD-075）**: アクティブセルへ寄せるのは、移動・入力・
  確定・取消・マスのクリックのときだけにした。公開 API は変わらない

## [0.1.0-alpha.28] - 2026-12-31

DD-074（色のついたマスの罫線）。

### Fixed

- **表示スケールが 100% を超えると、色のついたマスの罫線が薄くなる問題（render・DD-074）**: 値による書式（`columnFormats` の
  `cellBackground`）と結合したマス（`mergedCells`）の背景が罫線の画素に重なり、125%・175% では右と下の線がほとんど消えていた。
  行・列・セルの背景と状態表示も、125%・175% で線の隣の 1 画素に色がにじんでいた。背景を罫線と同じ実画素の境目にそろえた。
  公開 API と、表示スケール 100% の見え方は変わらない

## [0.1.0-alpha.27] - 2026-12-31

DD-073（行番号の列を隠す・cocomicare-shift のシフト表から）。

### Added

- **行番号の列を隠す設定 `rowHeaders`（grid・react・DD-073）**: `rowHeaders: false` で左端の行番号の列（52px）を列ごと無くし、最初の列を
  左端から始める。既定は `true` で、省略した表の見え方と座標は変わらない。両モード共通・mount 時固定（React は値が変われば開き直す）・
  view-local。隠した表では行の高さをドラッグで変えられない（`rowHeights` での指定と自動の行高は効く）

## [0.1.0-alpha.26] - 2026-12-30

DD-072（表の文字を ClearType で描く・cocomicare-shift の指摘から）。

### Fixed

- **表の文字だけが細くかすれて見える問題（grid・render・DD-072）**: 表の本体を描く canvas を透過で作っていたため、Chrome が文字に
  ClearType を使わず灰色の濃淡だけで描いていた。canvas を不透過にし、同じ画面の DOM の文字と同じ描き方にした（Windows の Chrome で確認。
  OS やブラウザーが ClearType を使わない環境では見え方は変わらない）。公開 API・プロトコルは変わらず、consumer のコードの変更は要らない

### Changed

- 表の場所は、最初の描画まで（共同編集では接続を待つ間も）セルの背景色の白になる。これまでは後ろのページの背景が見えていた

## [0.1.0-alpha.25] - 2026-11-20

DD-070-10（入力確定を表の大きさに比例させない・RM Database の計測から）。

### Changed

- **入力の確定・貼り付け・Undo・行の操作が表の大きさに比例しなくなった（core・DD-070-10）**: core の `applyOperation` は操作のたびに
  文書を丸ごと深く複製していた（100 万セルあたり約 180 ms。180 列 × 50,000 行で 1 セルの確定に約 1.6 秒）。複製を構造共有
  （書き換える 256 行のまとまりと行だけを写す copy-on-write）に変え、180 列 × 5,000〜50,000 行で 1 セルの確定は約 3 ms になった。
  行の挿入・削除は行の並びと行の情報を写すため行数に比例する（5 万行で 4〜8 ms）。単独モード・共同編集のクライアント（楽観適用・再ベース）・
  サーバーの sequencer のすべてに効く。公開 API・プロトコル・結果は変わらない（`applyOperation` の入力の文書を壊さない約束も同じ）。
  core の内部の約束として、適用の結果の `rowOrder`・`rowMeta`・`RowMeta`・`CellRecord`・`CellScalar` は前の文書と共有するため
  その場で書き換えない（型を読み取り専用にした。書くのは core の `writableRowOrder`・`writableRowMeta` を通す）。
  `serializeDocument`・`deserializeDocument` はセルの値を写す（スナップショットと文書が値を共有しない）

## [0.1.0-alpha.24] - 2026-11-20

DD-070（RM Database の一覧・登録画面・consumer 駆動）の子DD（DD-070-1〜9）で足したもの。

### Added

- **grid 選択の変更の通知（イベント `selection-change`・`GridInstance.selection()`・DD-070-2）**:
  `{ type: 'selection-change', activeCell, range }`（両モード共通）。`activeCell` は選択中のセル（`GridCellRef`）、`range` は枠を
  描いている範囲（`GridCellRange`＝左上・右下の行 ID・列 ID。1 セルだけのときも 1 × 1、結合の左上なら結合全体、ドラッグ中はドラッグの
  範囲）。前に知らせた内容と変わったときだけ、描画のループで 1 フレームに 1 回まで出す（初回のデータの描画の後に最初の選択を 1 回）。
  行の並びが変わって番号だけが変わったときは出さない。今の値は `selection()`（イベントより先に直前の操作の結果を返す。行が無い・
  boot 前・destroy 後は両方 `null`）。公開型 `GridCellRange`・`GridSelection`。React の ref handle にも `selection()`。
- **grid セルのダブルクリックの通知（イベント `cell-dblclick`・DD-070-2）**: `{ type: 'cell-dblclick', rowId, columnId }`。本体の
  セルのダブルクリックで、SDK の既定の動き（編集の開始・候補欄・カレンダー・読むだけのセルの `edit-blocked`）の後に出す（既定の動きは
  止めない）。結合範囲は左上のセル。見出し・列の境界（幅の自動調整）・行番号では出さない。
- **grid 見せる行と並び（`setRowView(rowIds | null)`・`visibleRowIds()`・DD-070-8）**: 表を作り直さずに行を並べ替える・絞り込む
  （スクロール位置・選択・Undo を保つ。5 万行・40 列で `setData` の約 1 秒に対し約 30 ms）。見せる行を見せる順に渡す（並べ替えは
  全部の行・絞り込みは残す行だけ）、`null` で文書の並びに戻す。並べ替え・絞り込みの計算は consumer が行う（`getRows` で値を読む）。
  一度きりの並び（Excel と同じ）で、値を変えても並び直さない。呼んだ後にできた行は文書の並びで一つ前の見えている行のすぐ後に出る。
  範囲の操作（選択・コピー・切り取り・範囲の消去・貼り付け・Ctrl+D）は見えている行だけ。隠した行の値は文書に残り `getRows` で読める。
  選択は行 ID を追い、選択中の行を隠すと近くの見えている行へ移る。編集中に呼ぶと編集中のセルを確定してから変える（IME の変換中は
  変換が終わってから）。`scrollToRow`・`setActiveCell` で隠した行を指したら何もしない（診断 info `row-hidden`）。view-local・
  同期 throw しない（配列でも null でもない・文字列でない要素を含むなら何も変えずに、文書に無い行 ID は除いて、診断 warn
  `row-view-invalid`）。`visibleRowIds()` は今見せている行を見せる順に返す
  （CSV を「見えているとおり」に作る材料）。React の ref handle にも。両モード（共同編集モードでは参加者ごとの並びで、他の参加者の
  挿入・削除・値の変更・切断と再接続・拒否の巻き戻しでも決まりどおり。サーバーの初回の状態を受け取る前に呼んだ指定は、受け取った後に効く・
  DD-070-9）。
- **grid 見せる列の切り替え（`hiddenColumns`・`setHiddenColumns(columnIds)`・DD-070-7）**: 列を作り直さずに隠す・見せる（スクロール
  位置・選択・Undo を保つ）。隠した列は列の並びと番号を変えずに幅 0 で残す（Excel と同じ）ので、2 段の見出し・罫線・結合・固定列数・
  列ごとの設定はそのまま効く。クリック・ドラッグ・列幅の境界のつまみは見えている列だけ。選択中のセルが隠した列に入ったら動いてきた
  向きの次の見えている列へ寄せる（矢印・Tab・Enter・`setActiveCell`・隠したときの今のセル）。範囲の選択・コピー・貼り付けは隠した
  列を含む（Excel と同じ）。`scrollToColumn` は隠した列なら何もしない。保存する列幅（`layout`）に 0 は入れない（見せると元の幅）。
  view-local・両モード。未知の列は捨てて診断 warn（`hidden-columns-invalid`）。React は prop `hiddenColumns`（開き直さずに setter）。
- **grid 見出しの印と位置（DD-070-6）**: 列の見出しの印 `columnHeaderMarks`（mount）・`setColumnHeaderMarks(marks)`（ColumnId →
  `{ sort?: 'asc' | 'desc', filter?: 'available' | 'active' }`。見出しの右端に、右から絞り込みのボタン〔available＝枠と ▼・active＝塗り〕、
  その左に並べ替えの三角。名前は印を除いた幅の中央）と、列のまとまりの開閉の印 `columnGroupMarks`・`setColumnGroupMarks(marks)`
  （まとまりの id → `{ collapsed }`。上の段の名前の左に ▾／▸）。`GridColumnGroup` に任意の `id`（既定は `caption`）。どれも
  view-local・両モード・開き直さない（React は prop の変化で setter を呼ぶ）。並べ替え・絞り込み・折りたたみそのものは consumer が行う。
  不正な項目・未知の列はその項目だけ捨てて診断 warn（`column-header-mark-invalid`）。`header-click` に `rect`（見出しのセルの
  矩形）と `target`（`'filter'`＝絞り込みのボタンの上・`'caption'`）。新しいイベント `column-group-click`（`groupId`・`caption`・
  `columnIds`・`rect`。2 段の見出しの上の段のクリック）。公開型 `GridColumnHeaderMark`・`GridColumnGroupMark`。
- **grid 表のデータを読む（`GridInstance.getRows(options?)`・DD-070-5）**: 文書の並びで全部の行を `{ rowId, cells }`（ColumnId →
  表示文字列・空のセルは無し）で返す。`setData` の行と同じ形で、そのまま渡せば同じ表になる。値は自分の未確定の変更を含む今の値で、
  共同編集モードでは他の参加者の確定も含む（画面側の consumer が並べ替え・絞り込み・CSV の書き出しの材料を得る手段）。
  `options.columnIds`・`rowIds` で絞れる（未知は無視）。同期で返す。boot 前・destroy 後は `[]`。180 列 × 数万行を全部読むと文字列を
  全部作るので重い（並べ替えにはキーの列だけを読む）。公開型 `GridRowData`・`GridReadRowsOptions`。React の ref handle にも。
- **grid 数値の列（`columnTypes` の `{ type: 'number', invalidMessage? }`・DD-070-4）**: 確定しようとしている値が空でなく、SDK の
  型変換（全角数字・全角マイナス・3 桁区切りは数値）で数値にならなければ拒否する（`ND`・`<0.1`・`12.5%`・日付の形など）。経路は
  `validateCell` と同じで、入力を捨てて `cell-invalid`（`message` は `invalidMessage`・既定「数値を入力してください」）。貼り付け・
  Ctrl+D／Ctrl+R は 1 件でも不正なら全体を拒否。数値として通ったセルはそのあと `validateCell` にも渡す。`setData`・リモートの値は検証
  しない。`stringColumns` と同じ列・空の `invalidMessage` は mount 時に `column-types-invalid`。公開型 `GridNumberColumnType`。
- **grid 下方向・右方向へのコピー（Ctrl+D・Ctrl+R・DD-070-3）**: Excel と同じく、範囲が 2 行以上なら一番上の行を残りの行へ
  （Ctrl+R は一番左の列を右の列へ）、1 行（1 セル）なら上の行（左の列）のセルを写す。写す値は表示文字列を貼り付けと同じ型変換に
  通したもの（コピーして貼り付けたのと同じ結果）。書き込みは貼り付けと同じ経路で、読むだけのセルを飛ばして `cells-skipped`
  （`operation: 'fill'`）、`validateCell` は 1 件でも拒否すれば全体を拒否（`cell-invalid` の `source: 'fill'`）、Undo は 1 回、
  共同編集は 1 つの SetCells（OCC）、10 万セル超は実行前に拒否。選択は動かさない。表全体が `readOnly` なら
  `edit-blocked`（`input: 'fill'`）。編集中に押したときは何もせず、ブラウザーの既定（ブックマーク・再読み込み）だけを止める
  （変換中は触らない）。

### Changed

- **プロトコル: welcome に任意の項目 `bootstrapFollows` を追加（DD-070-9）**: server がこの welcome の後に bootstrap を送るとき
  true。revision 0 でも初期文書（`initialDocument`・`seedRows`）が空でなければ bootstrap を送るが、client は revision だけで判定して
  いたため、welcome と bootstrap の間に「初回の状態を受け取った」と扱っていた（`getRows` が空の文書で `[]` 以外を返す前提が崩れる・
  `setRowView` が空の文書で組み立てられる）。client はこの項目を見て bootstrap を待つ。省略は従来の判定（旧 server と互換・
  server と client は同じ版にそろえて配る）。
- **行の並びが変わったときの選択の追従（再ベース）はフォーカスを移さない（DD-070-8）**: これまでは選択中の行の番号が変わると
  グリッドの入力欄へフォーカスを移していたため、外の入力欄で打っている間に他の参加者が行を挿す・消す・`setRowView` を呼ぶと、
  次の文字がグリッドへ入ることがあった。選択中の行が消えて同じ番号の別の行になったときも、在席（presence）を新しい行で知らせ直す。

- **数値の表示文字列から指数表記をなくした（DD-070-5）**: `0.0000001`・`1e21` のような値は、これまで `1e-7`・`1e+21` と表示し
  `cell-commit`・コピー・`remote-change` にもその形で出していたため、`setData` に戻すと文字列になった（入力の型変換は指数表記を
  数値として受けない）。指数表記の無い十進（`0.0000001`・`1000000000000000000000`）にした。値は変わらない。
- **共同編集モードの `rejected` は、拒否した操作を除いて画面の値を作り直した後に出す（DD-070-5）**: 購読者がその場で `getRows()`
  などを読んでも拒否した値が残らない。依存の競合より先に拒否そのものを知らせる順は従来どおり。
- **`GridEvent` に `selection-change`・`cell-dblclick` を追加**（union の拡張。`GridEvent` で網羅的に分岐している consumer は分岐を足す）。
- **`header-click` に `rect`・`target` を追加、`GridEvent` に `column-group-click` を追加（DD-070-6）**（項目と union の追加）。
- **render の見出しの描画を `header-layer` へ移した（DD-070-6）**: 印の無い見出しの描き方は変わらない。
- **`GridColumnType` に `GridNumberColumnType` を追加（DD-070-4）**（union の拡張）。
- **`'fill'` を union に追加（DD-070-3）**: `GridEditBlockedInput`・`cells-skipped` の `operation`・`cell-invalid` の `source`。
- **グリッドに入力の焦点がある間の Ctrl+D・Ctrl+R はブラウザーの既定（ブックマーク・再読み込み）を起こさない（DD-070-3）**。

### Notes

- DD-070-1（計測）: 180 列 × 5,000〜50,000 行で、スクロールは目標の中。**1 セルの入力確定は表のセルの数に比例して遅い**
  （空でないセル 90 万で 178ms・900 万で 1.6 秒。core の `applyOperation` が操作のたびに文書を丸ごと複製するため）。直す子DDを提案中。
  メモリは空でないセル約 420 万で 300MB（詳細は `doc/archived/DD/DD-070-1_180列の表の計測.md`）。

## [0.1.0-alpha.23] - 2026-11-08

### Added

- **grid セルごとの背景色（行データの `cellBackgrounds`・`GridInstance.setCellBackgrounds`・DD-069）**: `GridStandaloneRow.cellBackgrounds`
  （ColumnId → CSS の色）で、セル 1 つずつに背景色を付ける（hiroshima-keikaku の部署別シートの「白＝入力できる／灰＝読むだけ」）。
  重なり順は 列の背景 → 行の背景 → **セルの背景** → 値に応じた書式・状態表示（`cellStatus`）で、結合したセルは左上のセルの色。
  置き場の決まりは `cellStatus` と同じ（`setRows` は渡した行を丸ごと置き換え・省略は保つ・`{}` で消す、`setData`／`initialData` は
  作り直す、未知列は静かに飛ばす）。両モード共通の `setCellBackgrounds([{ rowId, cellBackgrounds }])`（共同編集モードでは各クライアントの
  画面だけ・boot 前に呼んでもよい）。**view-local**（文書・Operation・cell-commit・Undo は変わらない）。空・空白だけ・文字列でない色は
  そのセルだけ捨てて診断 warn（`cell-background-invalid`。mount 時も例外にしない）。公開型 `GridCellBackgroundRow`。React の
  ref handle にも `setCellBackgrounds`。
- **grid 読むだけのセルへの入力の通知（イベント `edit-blocked`・`cells-skipped`・DD-069）**: 読むだけのセル（`readOnlyColumns`・
  `readOnlyRows`・行データの `readOnlyColumns`・結合範囲・表全体の `readOnly`）で編集を止めたとき、
  `{ type: 'edit-blocked', rowId, columnId, input, reason }` を出す（両モード共通・1 回の操作で 1 回）。`input` は `key`（印字キー・
  日本語入力オンの打鍵）・`delete`（Delete・Backspace）・`f2`・`dblclick`・`paste`・`cut`・`clear`、`reason` は `grid-readonly`・
  `merged`・`readonly-row`・`readonly-column`・`readonly-cell`（重なるときはこの順で先のもの）。結合範囲は左上のセルとして知らせる。
  印字キーの通知は打鍵の処理が済んだ後（次のキー・クリックの処理より前）に出すので、受け取ってすぐ `setActiveCell` などを呼んでよい。
  変換中・編集中は出さない。貼り付け・切り取り・範囲の消去で読むだけのセルを飛ばしたら `{ type: 'cells-skipped', operation, cells }`
  （書き込みの後に 1 回）。
  止める動き・診断（`readonly-*-blocked`／`-skipped`・`merged-cell-*`）は従来どおり。公開型 `GridCellRef`・`GridEditBlockedInput`・
  `GridEditBlockedReason`。React は `onEvent` でそのまま届く。

### Changed

- **`GridEvent` に `edit-blocked`・`cells-skipped` を追加**（union の拡張。`GridEvent` で網羅的に分岐している consumer は分岐を足す）。
- **render の背景の描画を `background-bands` へ切り出した（DD-069）**: 列・行の背景の描き方は変わらない。

### Notes

- 実 IME（日本語入力オン）で読むだけのセルに打ったとき、通知が 1 打鍵で 1 回届き変換が始まらないことの確認は未実施（Manual Gate）。
  synthetic の打鍵（`Process`）は単体テスト、印字キー・ダブルクリック・貼り付け・切り取り・範囲の消去は実ブラウザーの E2E で確認した。
- 選択式列の候補欄を開く操作（Alt+↓・検索つきの列の 1 回のクリック）を止めたときは通知しない（印字キー・F2・ダブルクリックは通知する）。

## [0.1.0-alpha.20] - 2026-11-08

### Fixed

- **結合セルの二重の選択枠（DD-066）**: Navigation 中の枠を結合範囲全体の矩形に揃え、内側の1セルぶんの枠を解消。自動 focus なしの初期表示も範囲全体を囲む。スクロールで一部が隠れたときは枠を所属 pane 内へ clip し、左上セルだけが隠れても結合の残りが見えれば表示と focus を保つ。隣の通常セルの編集・IME・候補欄・日付の配置は従来どおり。

### Changed

- **grid 内部構造の変更（DD-065）**: mount の配線を機能ごとの部品へ分割し、キー入力の優先順位を明示。公開 API・挙動の変更なし。DD-065 単独では配布せず、本版へ同梱。

## [0.1.0-alpha.19] - 2026-11-08

### Added

- **grid セルの結合（mount オプション `mergedCells`・`GridInstance.setMergedCells`・DD-064）**: 左上のセル（`rowId`・`columnId`）と
  行数・列数（`rowSpan`・`columnSpan`・省略は 1）で範囲を指定すると、1 つのセルとして描く（背景・文字・書式・状態表示は左上のセル。
  範囲の中のグリッド線と `rowBorders`・`columnBorders`・`defaultRowBorder` は描かない。文字は範囲の中に収め、収まらなければ …）。
  両モード共通・**view-local**（文書・Operation・cell-commit・Undo は変わらない）。公開型 `GridMergedCell`。
  - **読むだけ**: 範囲の中は編集開始・Delete／Backspace・候補欄・カレンダーを開かない。貼り付け・範囲の消去・cut は範囲のセルだけ
    飛ばす（診断 `merged-cell-skipped`）。Undo／Redo・`setData`・`setRows`・リモートの変更は通す
  - **選択・移動**: 範囲の中のクリック・`setActiveCell` は左上を選び、枠は範囲全体。矢印・Tab・Enter は範囲を 1 つのセルとして動く。
    範囲の選択（Shift＋矢印・Shift＋クリック・ドラッグ）は結合を含むまで広がる。コピーは左上に値・残りは空。`cell-hover` は左上の
    セルと範囲全体の `rect`
  - **張る時**: 次の描画の時に、その時の行の並びで範囲の行 ID を覚えて張る（`setData` と `setMergedCells` は同じ処理の中なら
    どちらを先に呼んでもよい）。範囲の上下に行が入っても一緒に動き、範囲の行が欠けた・間に行が入った結合は捨てる（`merged-cell-broken`）。
    左上の行が無い・行が足りない間は描かない（`merged-cell-unresolved`・行が届けば張る）。固定行の境界をまたぐ・先の指定と重なる
    結合は描かない（`merged-cell-conflict`）。`frozenRowCount` の既定は 1 なので、先頭の行から結合するときは `frozenRowCount: 0`
  - 結合範囲の文字で行の高さを自動で伸ばさない（Excel と同じ）
- **grid 2 段の見出し（mount オプション `columnGroups`・DD-064）**: `[{ caption, columnIds }]` で列のまとまりの名前を見出しの上の段に
  出す（両モード共通・mount 時固定・表示だけ・見出しは 48px）。まとめていない列は 2 段ぶんの高さに名前。上の段のクリックは
  `header-click` を出さない。公開型 `GridColumnGroup`。
- **公開エラーコード `merged-cells-invalid`**: `mergedCells` の形の誤り（未知の列・右端を越える・固定列の境界をまたぐ・1×1・
  span が 1 以上の整数でない・同じ左上の重複）で mount 時に fail-fast（config phase）。`setMergedCells` の形の誤りは throw せず、
  その指定だけ捨てて診断 warn（同じ code）。`columnGroups` の形の誤りは既存の `column-display-invalid`。
- **react**: `mergedCells` props（値が変わっても開き直さずに `setMergedCells` を呼ぶ・`readOnly` と同じ）と `columnGroups` props
  （値が変われば開き直す）。

### Changed

- **`GridErrorCode` に `merged-cells-invalid` を追加**（union の拡張。`GridErrorCode` で網羅的に分岐している consumer は分岐を足す）。

### Notes

- 実 IME での確認（結合範囲の隣のセルへ矢印キーで移って入力を始める）は未実施。結合範囲は textarea を読み取り専用にするため
  変換は始まらない設計（readOnlyColumns と同じ機構）。
- 契約: `doc/DD/DD-064/contract.md`（DD のアーカイブ後は `doc/archived/DD/DD-064/contract.md`）。

## [0.1.0-alpha.18] - 2026-10-26

### Added

- **選択式列の検索入力（`GridSelectColumnType.searchable`・nanairoware3 DD-243-10）**: `GridSelectColumnType.searchable?: boolean` を追加（既定 false・既存APIと共存、移行不要）。true の列は単一クリックでも開き、独立した検索入力で部分一致（NFKC・大小文字・空白を正規化）に絞る。検索文字そのものは保存せず、候補だけを既存の検証・競合検出経路で確定する。IME変換中・変換確定Enterで候補を確定しない。既定の前方一致の文字選択・自由入力の補完は維持。実OS IME・スクリーンリーダーは未受入れ。

## [0.1.0-alpha.17] - 2026-10-26

### Added

- **表示の文字と罫線の設定（mount オプション `appearance`・nanairoware3 DD-243-10）**: 本文・見出しの font、列ごとの font、
  グリッド線の色を初回 mount で指定できる（表示専用。省略時は本文 13px・見出し 12px のまま）。Canvas 描画・省略／折り返し幅・
  列幅の自動調整・セル入力欄に同じ指定を使い、文書値・選択・保存には影響しない。React は同名 props（値が変われば開き直す）。
  詳細は README「組み込み先の文字・罫線設定（alpha.17）」。

## [0.1.0-alpha.16] - 2026-10-22

### Added

- **grid 状態表示の色（mount オプション `cellStatusColors`・DD-061）**: `{ error?: { frame?, background? }; warning?: { … } }` で
  DD-060 のセルの状態表示の枠と背景の色を変える（両モード共通・mount 時固定）。省略した水準・項目は既定色。未知のキー・空の色は
  mount 時に `column-types-invalid`。CSS の色としての妥当性は検査せず、不正な色は既定色で描く。React は同名 props（値が変われば開き直す）。
- **grid 両モード共通の状態の付け外し（`GridInstance.setCellStatus`・DD-062）**: `setCellStatus([{ rowId, cellStatus }])` で、
  共同編集モードでもセルの状態表示を付け外しできる（行を丸ごと置き換え・`{}` で消す）。状態は各クライアントの画面だけに持ち、
  サーバーへ送らず他の参加者には出ない。単独モードでは `setRows`／`setData` の `cellStatus` と同じ置き場を使う（`setData` は作り直す）。
  boot 前に呼んでもよい（単独モードは `setData`/`setRows` と呼んだ順に適用）。`cell-hover` の `status` も両モードで載る。
  公開型 `GridCellStatusRow`。React の ref handle にも `setCellStatus`。
- **grid 確定前の検証（mount オプション `validateCell`・イベント `cell-invalid`・DD-063）**: `validateCell({ rowId, columnId, value })`
  が文字列を返すと、その値の確定を止める（両モード共通・同期）。拒否された入力は捨てられ（文書・サーバー・Undo は変わらない）、
  編集は閉じ、`cell-invalid`（`source`＝`edit`/`select`/`date`/`paste`・`cells`＝拒否したセルとメッセージ）が確定処理の後に出る。
  貼り付けは 1 件でも不正なら全体を拒否する。空にする確定（Delete・範囲クリア・cut）・Undo/Redo・`setRows`/`setData`・リモートの
  変更は検証しない。例外を投げたら通して診断 `validate-cell-threw`。読み取り専用が先に効く。公開型 `GridCellValidationInput`・
  `GridInvalidCell`。React の `validateCell` props は関数を差し替えても開き直さない（有無が変わったときだけ開き直す）。

### Changed

- **grid セルの状態表示の置き場を backend から切り出した（DD-062）**: 単独モードの挙動（`setRows`・`setData`・`initialData` の
  `cellStatus`、未知列のスキップ、不正値の `cell-status-invalid`）は変わらない。

## [0.1.0-alpha.15] - 2026-10-22

### Added

- **grid 負の数の表示書式（`columnDisplayFormats` の number に `negative`・DD-059・OFIC O1）**: `negative: { style?, color? }` で、
  Excel の `#,##0_);[Red](#,##0)` のように負の数を表示する。`style` は `'minus'`（既定・従来どおり `-1,234`）・`'triangle'`
  （`▲1,234`。`-` と同じ位置＝prefix の後）・`'parentheses'`（`(1,234)`。prefix〜suffix の全体を囲む）。`'parentheses'` の列は
  正の数と 0 の右に `)` 1文字分の余白を取り、正負の一の位をそろえる（Excel の `_)`。列境界ダブルクリックの自動列幅も余白込み）。
  `color` は負の数の文字色で、columnFormats の `textColor` が一致したセルはそちらが勝つ（バッジの文字も同じ）。0 に丸まる負数
  （decimals=1 の -0.04 → `0.0`）は負として扱わない。描画だけを変え、cell-commit・コピー TSV・columnFormats の判定・編集中の値は
  raw のまま。不正な `style`・空の `color` は mount 時に `column-display-invalid`。公開型 `GridNegativeNumberFormat` を追加し、
  公開 `.d.ts` の差分は追加のみ。React の `columnDisplayFormats` でもそのまま使える。
- **grid セルの状態表示（単独モードの行データに `cellStatus`・DD-060・OFIC O2）**: `GridStandaloneRow.cellStatus`
  （ColumnId → `{ level: 'error' | 'warning'; message? }`）で、consumer が確定後に検証した結果をセルに付ける。`error` は赤枠＋薄赤の背景、
  `warning` は橙枠＋薄黄の背景で、値の有無によらず描く（色は固定。列背景・行背景・columnFormats の背景より優先）。`message` は描かず、
  ホバー時の `cell-hover` の新しいフィールド `status` に載る（ツールチップは利用側が `rect` で出す）。ホバー中のセルの状態が変わったら
  同じセルのまま `cell-hover` を出し直す。`setRows` では渡した行の状態を丸ごと置き換え、省略した行は保つ（`{}` で消す＝行の
  `readOnlyColumns` と同じ）。`setData`／`initialData` では作り直す。文書のデータではなく、cell-commit・コピー TSV・Undo/Redo の
  対象外（利用者がセルを編集しても消えない）。未知列は静かにスキップ、不正な `level` は無視して診断 `warn`（`cell-status-invalid`）。
  単独モード専用。公開型 `GridCellStatus` を追加し、公開 `.d.ts` の差分は追加のみ。React の `initialData`・`ref.setRows` でもそのまま使える。
  不正値の確定そのものを止める検証フックは対象外（要求が増えたら別DD）。

### Fixed

- **grid 不正な文字色のとき、直前に塗った色で文字を描いていた（DD-059）**: Canvas は不正な色の代入を無視するため、columnFormats の
  `textColor` が不正だと、そのセルの背景色・バッジのチップ色・pane の背景色などで文字を描き、読めなくなることがあった。
  既定の文字色（数値は数値色）で描く。

## [0.1.0-alpha.14] - 2026-10-13

### Fixed

- **grid の高DPI描画（DD-058・広島空港 H15）**: Canvas の原点が実画素の端数位置に来ると文字・罫線が再補間されてにじむ問題を修正。
  base/overlay を同じ最寄りの実画素へ配置し、表示サイズと合成方法を合わせて描画済みの画素を保持する。表のサイズを変えずにページ内で移動した場合も次の描画フレームで補正する。
  CSS サイズを変えずに DPR だけが変わった場合も両 Canvas を再確保して描き直す。公開API・IMEの座標計算・protocol・snapshot は変更なし。
  実機 Chrome のGPU合成とWindows表示スケール125%の目視確認は未実施。CanvasとDOMの文字アンチエイリアス方式の差は残る。

## [0.1.0-alpha.13] - 2026-10-13

### Changed

- **grid 候補のみの選択式列の文字選択（DD-057・広島空港 H14）**: `allowFreeText:false`（既定）のセルで印字文字を打つと、
  候補欄を開き、その文字に前方一致する最初の候補をハイライトする（大小文字は無視）。`b` → `B`、`721` → `721 保安費`。
  候補一覧は全件のまま、開いている間は文字を追加して選び直し、Backspace で末尾を1文字戻せる。Enter で選んだ候補を確定する。
  不一致・全消去はハイライトなしとなり、Enter は閉じるだけで値も SetCells 送信も変わらない。閉じる・開き直すと検索文字をリセットする。
  矢印・クリックによる明示的な選択、自由入力併存列（`allowFreeText:true`）の picker/suggest、IME/composition の経路は従来どおり。
  IME の確定文字による検索は対象外で、日本語候補は矢印・クリックで選ぶ。公開シグネチャ・API版・protocol・snapshot は変更なし。

### 破壊的変更（操作仕様）

- **厳格モードの印字キーは「開くだけ」から「開いて選ぶ」へ変更**: 従来は打った文字を捨て、現値または先頭候補を Enter で確定していた。
  候補に一致しない文字を打ったあと Enter で現値・先頭を確定する操作には依存できなくなる。明示的に開く F2/Enter/Alt+↓/ダブルクリック、
  開いている間の ↑↓/Enter/Esc/Tab の操作は維持する。候補のみの列への印字文字・Backspace を除き、前段のキー消費は従来どおり。

## [0.1.0-alpha.12] - 2026-10-12

### Added

- **server-hono `ServerInstance.addDocument`・`removeDocument`（実行中の文書の追加と撤去・DD-056-3・広島空港 H13）**: serve を
  止めずに文書を足し・外す。追加は起動時の文書と同じ構成・復旧（保存先に履歴があれば続きから）・初期文書の作成まで済んだら解決し、
  以後 `?documentId=` で接続できる。撤去は ① 以後の接続・`/config`・`submit` を拒否（404・reject）② その文書の接続をすべて切る
  （close code 1001。切断中に届いたフレームも捨てる）③ 受理済みの操作の永続化・配信・`onAccepted` を待つ ④ 保存先を閉じる
  （実行中の snapshot 生成の終了を待つ）の順で行い、**保存先は消さない**（同じ保存先で足し直すと続きから復旧する）。外した文書の
  クライアントの再接続・再送は受け付けない。重複・処理中・`stop()` 後は reject し、`stop()` は処理中の追加・撤去の終わりを待つ。
  `documentIds`・`quarantined` は読むたびに最新になった（検疫した ID を足し直せたら外れる）。診断コード `document-added`・
  `document-removed`（info）を追加。公開 `.d.ts` の差分は追加のみ。

### Fixed

- **server-hono 停止・撤去で実行中の snapshot 生成を待たずに保存先を閉じていた（DD-056-3）**: snapshot は fire-and-forget で
  生成されるため、`stop()` の後にストアへ書き込みうった。close で新しい生成を止め、実行中の生成の終了を待ってから閉じる。
- **server-hono consumer の oplog ストアを、直列化キューに残った append の途中で閉じうった（DD-056-3）**: adapter の close が
  キューの完了を待ってから consumer の `close` を呼ぶ。
- **server-hono 切断した接続から切断ハンドシェイク中に届いた join で、同じ接続のまま再参加できた（DD-056-3）**: 不正なフレーム・
  文書の不一致などで切った接続、TTL で外した接続から後で届いたフレームを捨てる。
- **server-hono 文書撤去・追加の callback 再入と close 失敗（DD-056-3 レビュー反映）**: 不一致診断から文書を撤去した後も処理中のフレームを捨て、認証情報を失った操作を受理しない。復旧 callback の前に追加を追跡し、再入した stop が追加の終了を待つ。ストア close が失敗しても両ストアの後始末を試し、失敗した文書を remove の再試行・stop の後始末対象へ残す（後始末未完了の同じ ID は追加できない）。

## [0.1.0-alpha.11] - 2026-10-12

### Added

- **server-hono `authorizeOperation`（操作ごとの書込の認可・DD-056-1・広島空港 H11）**: WebSocket 接続から届いた文書操作
  （setCells / insertRows / deleteRows）を、sequencer の新しい**認可段**（operationId 冪等 → clientSequence → baseRevision →
  **認可** → 検証 → 適用）で consumer のフックに判定させる新しい serve オプション。`true` を返した操作だけを受理し、それ以外は
  新しい拒否コード **`permission-denied`** で送信元にだけ拒否を返す。**拒否してもサーバーは止まらない**（fail-stop しない・接続も
  切らない）。clientSequence は消費するため、同じクライアントの次の操作は通常どおり判定される。revision・操作ログ・`onAccepted` は
  動かない。受理済み操作の再送・`ServerInstance.submit`（サーバー起点）・seed は判定しない。`true` 以外の戻り値（Promise を含む）と
  throw は拒否（fail-closed・返された Promise の reject も捕捉する）。フックの中からの `submit`・`stop` は何もせず reject する
  （sequencer の処理の途中に再入させない）。公開型 `ServeOperationAuthorizationRequest`・`ServeAuthorizeOperation` を追加し、
  `ServeRejectCode` に `'permission-denied'` を足した。診断コード `operation-denied`（info）・`authorize-error`・
  `authorize-invalid-result`・`authorize-reentry`（error）を追加。
- **grid 公開競合コード `permission-denied`（DD-056-1）**: サーバーの認可段の拒否を `rejected` イベントの `conflict.code` で
  `permission-denied` として通知する（送った側の画面は既存の reject と同じく元に戻る）。Undo／Redo の補償操作が認可で拒否された
  場合も `undo-blocked`／`redo-blocked` より `permission-denied` を優先する。
- protocol: `RejectCode` に `'permission-denied'` を追加（protocolVersion は 1 のまま。旧クライアントは未知のコードとして
  通常の巻き戻し＋`conflict.code: 'unknown'` になる）。
- 公開 `.d.ts` snapshot の差分は追加のみ（`GridConflictCode` の union に 1 値を足したため、consumer 側で全コードを網羅する
  `switch` の exhaustiveness 検査を書いている場合は `permission-denied` の分岐が要る）。
- **grid `GridInstance.setReadOnly`（表示専用の実行時切替・DD-056-2・広島空港 H12）**: mount オプション `readOnly` を、開き直さずに
  実行中に切り替える。共同編集セッション・未送信の操作・スクロール位置・選択を保ち、未送信の操作は通常どおりサーバーへ届く。
  `true` にするとき、編集中のセルは「確定して移動しない」で確定してから切り替える（入力を捨てない）。IME 変換中は textarea に触れず、
  文書を変える他の入口をすぐ止め、変換が終わってから確定・切り替える。
- **grid `GridInstance.pendingCount()`・`flush(options?)`（送り切り・DD-056-2）**: 自分の未確定の操作の数と、「呼んだ時点の編集中の
  セルを確定し、自分の操作がすべてサーバーで受理または拒否されるまで待つ」Promise。結果は `flushed`／`timeout`（既定 10 秒・
  `pendingCount`・`editing` 付き）／`stopped`（接続終端・destroy）で、reject しない。公開型 `GridFlushOptions`・`GridFlushResult` を追加。
- **react ref handle `pendingCount()`・`flush(options?)`（DD-056-2）**: grid へ直結（未 mount は `0`・`{ status: 'flushed' }`）。

### Changed

- server-hono: 停止の診断 `serve-stopped` を出す位置を `serve()` の包みから内部の停止処理へ移した（出る条件・内容は同じ。
  認可フックの中からの `stop()` の reject を未捕捉にしないため・DD-056-1）。
- **react `readOnly` prop は値が変わっても開き直さない（DD-056-2）**: 識別系 props から外し、同じ grid の `setReadOnly` を呼ぶ
  （これまでは destroy→mount で、未送信の操作・編集中のセル・スクロール位置が失われていた）。他の識別系 props と同時に変わって
  開き直す場合は、新しい mount が現在の値で作られる。公開型の変更はない（挙動の変化）。

### Fixed

- **grid 変換を確定した直後のクリック・グリッド外のクリックで入力が確定されない（DD-056-2）**: Tier 1（Chromium）では日本語の変換を
  Enter で確定したあと compositionend の後に非変換の input が来ないため、編集が「最終 input を待つ」状態に留まり、その直後に別の
  セルをクリックしても確定も移動もせず、グリッドの外（提出ボタン等）をクリックしても確定されなかった（次の打鍵か Enter まで）。
  クリック・blur の後に macrotask で判定し直し、まだ待っていれば textarea の値（変換確定後の実値）を最終 input の代わりに渡して
  確定する（別セルのクリックは元のセルへ確定してクリック先へ移る・グリッド外は確定して移動しない）。IME 状態機械は変更していない。
  `setActiveCell` を変換確定の直後に呼んだ場合も同じく確定して移る。

## [0.1.0-alpha.10] - 2026-09-13

### Fixed

- **grid 候補欄（選択式のドロップダウン・日付のカレンダー）が枠の端で切れる（DD-055・ReadyCrew RC16）**: 可視域の下端近くの
  セルで開くと候補欄が常にセルの下へ開き、横スクロールバーと枠の下で切れて候補を選べなかった。下の余白に入りきらず上の余白の
  ほうが広ければセルの上に開き（候補欄の下端をセルの上端に揃える）、高さは開いた側の余白に収めてはみ出す分を内部スクロールに
  する。向きは開いた時点で決め、開いている間はスクロール・絞り込みで上下に跳ねない。可視域の右端を越える位置では左へずらして
  収める。可視域はスクロールバーを除いた領域（DD-046 のセル追従と同じ基準）。
- **grid 行の高さが 128px を超える wrap 列の編集欄がセルの途中までしか覆わない（DD-055・ReadyCrew RC17）**: 編集欄の上限
  （8 行相当・DD-052-1）がセルの高さより優先され、高い行では上部 128px だけが編集欄になり、その下にシートの描画が見えていた。
  上限を `max(セルの高さ, 128px)` にしてセル全体を覆う（中身がセルより長ければセルの高さで内部スクロール）。あわせて、編集欄が
  可視域の下端を越える場合は下端までに縮めて内部スクロールにする（1 行分の高さは残す）。1 行の高さのセルの伸び方（128px まで）は
  変えない。
  - 公開 API・公開型の変更なし（公開 `.d.ts` snapshot の差分なし）。
- **配布**: 10 package を `0.1.0-alpha.10` へ更新。API 版は既存 `0.1.0-experimental` を維持する。

## [0.1.0-alpha.9] - 2026-09-13

### Added

- **react `stringColumns`・`rowOperations` props、`ref.setRows`（DD-054・ReadyCrew RC15）**: alpha.8 で grid Facade に
  入った3点（DD-052-2 `stringColumns`・DD-052-3 `rowOperations`・DD-052-4 `GridInstance.setRows`）を React Facade
  （`<NanairoSheetView>`）の props・ref handle から使えるようにした。`stringColumns`・`rowOperations` は
  `wrapColumns`/`readOnlyColumns` と同じ識別系 props（mount 時固定・値が変わると remount・同値の新規リテラルでは
  remount しない）。`ref.setRows(rows)` は grid の `setRows` へ直結し、未 mount 時は他の命令 API と同様
  `handle-before-mount` 診断とともに無視される。公開 `.d.ts` snapshot 差分あり（3 点の追加のみ）。
  あわせて、grid の mount オプション・`GridInstance` の公開メンバーのうち React Facade に写像されていないものを
  `npm run typecheck` で機械検出する型レベルの網羅性チェックを `packages/react/src/index.ts` に追加した
  （ランタイムに影響しない module-private な型のみ・.d.ts には出ない）。今回のような写像漏れの再発を防ぐ。
- **配布**: 10 package を `0.1.0-alpha.9` へ更新。API 版は既存 `0.1.0-experimental` を維持する。

## [0.1.0-alpha.8] - 2026-09-13

### Added

- **grid 長文セル編集（DD-052-1・ReadyCrew RC2）**: `wrapColumns` の列は、編集中の常駐 textarea が内容に合わせて下へ伸びる
  （8 行相当を上限に内部スクロールへ切り替える）。列幅は変わらない。`wrapColumns` 未指定の列・非 wrap 列は無変更。
- **grid `stringColumns`（DD-052-2・ReadyCrew RC12）**: 列単位で標準の型変換（date → number → string）を無効化し、
  空文字以外は常に string で保持する新しい mount オプション。編集確定・貼り付け・`setData` の全経路に一貫適用され、
  先頭ゼロ付き電話番号等が数値化されて元の文字列表現を失うのを防ぐ。既定（未指定）は従来どおり型変換する。
- **grid `GridStandaloneRow.readOnlyColumns`（DD-052-3・ReadyCrew RC3）**: 単独グリッドモード専用。行データに
  持たせた列指定だけをその行のセルに限って読み取り専用にする（mount 時の `readOnlyColumns`/`readOnlyRows` と同型の
  抑止・スキップ・保証層）。`setData` で行ごと差し替えるたびに再評価され remount 不要。共同編集モードでは無視される。
- **grid `rowOperations`（DD-052-3・ReadyCrew RC14）**: 行操作ショートカット（Ctrl+Shift+'+'/Ctrl+'-'）の有効・無効を
  切り替える新しい mount オプション（既定 `true`）。`false` でショートカットのみ無効化し、公開 API
  `insertRows`/`deleteRows` の呼び出しは対象外（consumer の明示的な行操作は妨げない）。両モード共通。
- **grid `GridInstance.setRows`（DD-052-4・ReadyCrew RC4）**: 単独グリッドモード専用。`setData` と違い渡した行
  だけを置換・追加し、言及しなかった行・Undo/Redo 履歴はそのまま保つ（値が変わったセルだけを 1 回の確定操作として
  記録）。未知の RowId は新規行として末尾へ追加する。readOnly はプログラム的な再注入として `setData` と同様に
  バイパスする。
- **grid `header-click` イベント（DD-052-5・ReadyCrew RC5）**: 列記号ヘッダーのクリック通知（両モード共通）。SDK は
  並べ替えを行わず `columnId` を通知するのみ。既存のセルクリック（選択・編集開始）の挙動は変えない。
- **grid `cell-hover` イベント（DD-052-5・ReadyCrew RC6）**: セルのホバー通知（両モード共通）。ポインタの位置する
  セルが変わったときだけ発火し（同一セル内の移動では再発火しない）、セルの viewport 矩形（`GridCellRect`）を運ぶ。
  SDK 自体はツールチップ等を描画しない（利用側が `rect` を使って自前で描く）。グリッド外・見出し領域・ドラッグ中は
  `rowId`/`columnId`/`rect` が `null` のイベントで通知する。

### Fixed

- **grid 参加しただけの利用者が参加者一覧に載らない（DD-053・広島空港 H10）**: セルを一度も選ばずにグリッドを
  開いただけの利用者が、他の利用者の `presence` イベント／`presences()` に載っていなかった（join 完了後、
  自分がアクティブセルを動かすまで presence を一切送っていなかったため）。join 完了（welcome 受信）のたびに
  presence を送るよう修正し、選択前の利用者も `activeCell: null` で一覧に載るようにした（再接続時も同様）。
  名前タグ・枠の描画は従来どおり `activeCell` が付くまで出ない。契約 §4「参加＝join 完了時点で載る」の明確化と
  位置づける（wire メッセージの種別・payload の形は変更なし。公開 .d.ts snapshot の差分は JSDoc のみ）。
- **grid Undo の幽霊エントリ（DD-052-4・ReadyCrew RC13）**: 単独グリッドモードで `onCellCommit` 内から consumer が
  同期的に `setData` を呼ぶと、`setData` の Undo 全消去より**後**に元の確定操作の Undo エントリが記録されてしまい、
  消去済みスタックへ実体のない「幽霊エントリ」が残っていた（`canUndo()` が誤って `true` のままになる）。Undo 記録を
  `onCellCommit` 通知より前に完了させるよう順序を修正した。公開 API・イベント契約の変更はない。

### Changed（破壊的変更・Experimental 0.x）

- **grid `wrapColumns` の列で Alt+Enter がセル内改行になった（DD-052-1・ReadyCrew RC1）**: 従来は Alt+Enter も通常の
  Enter と同じ「確定して下のセルへ移動」だったが、`wrapColumns` に含まれる列では Alt+Enter がキャレット位置へ改行を
  挿入し編集を続けるようになった（Excel と同じキー割当）。`wrapColumns` を指定していない列・`wrapColumns` 自体を
  使っていない consumer は無変更。**公開 API の追加・変更はない**（`.d.ts` snapshot 差分なし。既存オプションの挙動変更のみ）。
- **配布**: 10 package を `0.1.0-alpha.8` へ更新。API 版は既存 `0.1.0-experimental` を維持する。実装完了後に Codex
  CLI（xhigh・`doc/DD/DD-052/codex-review-result.md`）で差分全体をレビューし、指摘7件（P1×2・P2×5）を採用・修正済み。

## [0.1.0-alpha.7] - 2026-09-12

### Fixed

- **厳格な consumer 設定での型エラー（DD-050・広島空港 H9）**: consumer の tsconfig が `exactOptionalPropertyTypes`・`noUncheckedIndexedAccess` を
  有効にしていると、SDK のソース（各 package の `types: ./src/index.ts`）が consumer 側の型検査で 38 件の型エラーになっていた
  （`skipLibCheck` は .d.ts にしか効かないため consumer 側で回避できない）。SDK のソースを直し、Facade 3 つの入口から辿れるソースを
  2 フラグ付きで検査する `npm run typecheck:consumer-strict` を CI の checks に足した。
  - 公開 API・公開型の変更なし（公開 `.d.ts` snapshot の差分なし）。直したのは内部型の optional（`?: T | undefined`）、実行時に同値な
    書き換え、内部不変条件のガード。
  - react は、未指定の props を grid の mount オプションへ `undefined` のキーとして渡さず、キーごと省くようにした（grid 側の扱いは未指定と同じ）。
  - 他の厳格フラグ（`noPropertyAccessFromIndexSignature` 等）は対象外。
- **配布**: 10 package を `0.1.0-alpha.7` へ更新。API 版は既存 `0.1.0-experimental` を維持する。

## [0.1.0-alpha.6] - 2026-09-12

### Added

- **server-hono 受理通知フック `onAccepted`（Experimental・DD-049 H2）**: `serve({ onAccepted })` で、受理した操作を 1 件ずつ受け取れる
  （広島空港 予算共同編集 consumer 駆動。DB・保存先を持たない構成で、偽の oplog を渡さずに集計の再計算などを起動するための口）。
  - 呼ばれるのは revision を消費した受理だけ（reject・noop・再送の重複・seed/initialDocument・durable 失敗では呼ばれない）。
    永続化ありでは `append` 解決（durable）と ACK・配信の**後**に、文書ごとに revision 昇順で呼ばれる。
  - `ServeAcceptedEvent = { documentId, revision, actorId, origin: 'client' | 'server', envelope, changes }`。`changes` は SetCells の
    前後値（`previousValue`・同一 op 内の同一セルは逐次）で、insertRows/deleteRows は空配列。`envelope` は複製。
    `ServerInstance.submit` 起点は `origin: 'server'` で、hook の後に submit の Promise が解決する。
  - hook は待たない（fire-and-forget）。同期 throw・Promise の reject は新しい診断コード `on-accepted-error`（warn）になり、
    受理・配信・永続化には影響しない（`onDiagnostic` 未指定なら console.error）。hook 内の `submit` は可（実行中の hook が戻った後に
    revision 順で通知され、hook は入れ子に呼ばれない。無限ループ防止は利用側責務）。
- **grid `remote-change` イベント（Experimental・DD-049 H4・共同編集モード専用）**: サーバー確定（受理済み）の SetCells が committed に
  入るたび 1 op＝1 回、`{ type: 'remote-change', change: { origin: 'local' | 'remote' | 'server', revision, actorId, changes } }` を発火する。
  `changes` は `cell-commit` と同じ表示文字列の前後値。自分の確定もサーバー確定後に `origin: 'local'` で届く。楽観適用のまま
  rollback/reject された op、snapshot bootstrap（初回接続・1,000 revision 超の差分がある再接続）で確立した状態、行の挿入・削除は
  通知しない。単独グリッドモードでは発火しない。型 `GridRemoteChange` / `GridRemoteChangeOrigin` を追加。
- **grid 参加者一覧 `presence` イベントと `GridInstance.presences()`（Experimental・DD-049 H5・共同編集モード専用）**: 先頭に自分
  （`self: true`）、続いて他者をサーバーから届いた順に並べた `GridPresenceUser { userId, displayName, activeCell, self }` の一覧。
  一覧が変わったとき（初回 join・他者の参加/移動/切断/TTL 失効・自分の移動）だけ発火し、`presences()` が現在値を返す。
  単独モード・初回 join 前・destroy 後は `[]`。型 `GridPresenceUser` / `GridCellAddress` を追加。
- **react `onRemoteChange` / `onPresenceChange` と `ref.presences()`（Experimental・DD-049）**: grid の同名イベントへの callback 系写像
  （差し替えで remount しない）と、`GridInstance.presences` 直結の handle メソッド（未 mount 時は `[]`）。
- 機能カタログ（紹介サイト）の「他ユーザーの編集位置表示」を提供中へ更新。
- 新しいオプション・イベントを使わない既存 consumer の挙動は不変。公開 `.d.ts` snapshot の差分は追加のみ。
- **配布**: 10 package を `0.1.0-alpha.6` へ更新。API 版は既存 `0.1.0-experimental` を維持する。

### Fixed

- **server-hono の配信順（DD-049・Codex P1）**: 永続化なしの `ServerInstance.submit` の配信（operations）が、直後に同じタイミングで
  届いたクライアント操作の配信より後になり、revision 順が入れ替わることがあった（クライアントは revision バッファで並べ直すため収束は
  していた）。受理した操作の配信を、接続の操作・サーバー起点の操作とも Room へ投入した順（＝revision 順）に揃えた（reject・noop・
  再送への ACK は従来どおり先行操作の durable 化を待たずに返す）。公開 API の変更なし。

## [0.1.0-alpha.5] - 2026-09-06

### Added

- **点線・破線と全行共通横罫線（DD-048・Experimental）**: `GridBorder.style`に`solid/dotted/dashed`を追加（省略はsolid）。grid/reactの`defaultRowBorder`で全データ行の下端へ共通線を指定でき、追加・削除・`setData`へ再mountなしで追従する。明示top/bottomが共通線より優先する。
- 点線はdevice幅wの四角＋隙間2w、破線は長さ4w＋隙間2w。pattern境界の既定格子線を抑止し、列・行・値背景を保持。固定paneをまたいで周期を揃え、見出し・データ外へ延長しない。
- Reactはstyle省略とsolid明示を同値として扱い、同値再renderでdraft・接続を保持。不正style/default設定は`border-config-invalid`。保存・コピー・共同編集protocolは不変。
- 配布10 packageを`0.1.0-alpha.5`へ更新。行操作自体のUndo/Redoは既存SDKと同じく未提供（セル値Undo/Redoは利用可能）。

### Fixed

- 最終行下端・最終列右端の1device px罫線がデータ領域のclipで消えるケースを修正し、外周でも最低1device pxを内側へ残す。

## [0.1.0-alpha.4] - 2026-09-05

### Added

- **行列の区切り罫線（DD-047・Experimental）**: grid/reactの`rowBorders`（RowId→top/bottom）と`columnBorders`（ColumnId→left/right）で、月境界・製品ブロック・集計行へ色と幅を指定した実線を描ける。型`GridBorder` / `GridRowBorders` / `GridColumnBorders`をgridから公開。
- 幅はCSS pxで`0 < width <= 8`、DPRに合わせてdevice pxへ丸める。同じ境界は太い線、同幅なら下行top／右列leftが勝つ。交点は太い線、同幅は横線を優先。行列背景・値ベース背景の上、選択・Presenceの下へ描画し、縦罫線では文字overflowを停止する。
- 空セル・固定pane・resize・行挿入/削除後のID追従に対応。ヘッダーへ延長しない。mount時固定の表示設定で、文書値・保存・protocol・hash・コピーTSV・cell-commitは不変。Reactは同値のネストした設定を再生成してもremountしない。
- 不正な幅/色・未知列は`border-config-invalid`でmountを失敗させる。未知行は`row-border-unknown` warn 1回、同IDの後着時に解決する。
- **配布**: 10 packageを`0.1.0-alpha.4`へ更新。API版は既存`0.1.0-experimental`を維持する。任意セル範囲の囲み、破線、書式保存、動的setter、Excel罫線入出力は対象外。

## [0.1.0-alpha.3] - 2026-09-05

### Fixed

- **セル移動先の可視性（DD-046）**: `setActiveCell` / `scrollToRow` / `scrollToColumn` の移動先がネイティブスクロールバーに隠れる問題を修正。スクロールバーを除く可視領域へ収める。公開シグネチャ・文書・保存形式は変更しない。
- **配布**: 10 package の pack closure を `0.1.0-alpha.3` に更新。

## [0.1.0-alpha.2] - 2026-09-05

### Added

- **grid 行単位の静的背景色 `rowBackgrounds`（Experimental・DD-045）**: `RowId → CSS color` の mount オプションで、
  値によらない行全体の帯（結論行・区切り行等）を描く。**空セルも塗り**、固定 pane の左右・横スクロール先まで帯が続く。
  `columnBackgrounds` と交差したセルは行背景が勝ち、`columnFormats` の値ベース背景はさらに上から勝つ。RowId は描画時に現在位置へ
  解決するため、行挿入・削除後も同じ行実体へ追従する。未知 RowId は `row-background-unknown` warn 1回のみ、空/空白色は
  `column-types-invalid` で mount を fail-fast する。view-local で、文書状態・protocol・snapshot・hash・`cell-commit`・コピー TSV は不変。
- **react `rowBackgrounds` prop（Experimental・DD-045）**: grid の同名オプションへ1:1写像する識別系 prop。Record のキー順を
  正準化し、同値なら remount せず、値が変わったときだけ remount する。
- **配布**: 10 package の pack closure を `0.1.0-alpha.2` に更新。実tarballの同梱物・manifest・独立consumerを検証する。

## [0.1.0-alpha.1] - 2026-09-04

### Fixed

- **Tarball 同梱物の健全化（DD-044）**: TSソース配布を維持したまま、配布対象10 packageの `files` を製品runtime資産へ限定し、
  consumerでは解決不能なモノレポ専用 `tsconfig*.json` とテストコードを除外。release gateが全entrypointの存在と禁止ファイル0を検査する。
  `@nanairo-sheet/react` を標準配布セットへ追加し、React consumerが旧tarballを手作業で補う経路も解消した。

### Added

- **server-hono 複数文書 serve（Experimental・DD-043・ADR-0025）**: 1 プロセスで**複数の文書（Book / board）**を serve できる
  （松下 納入計画 consumer の「年度単位で board を切り替える」要件。v1 は**起動時に決めた N 枚固定**）。
  - `ServeOptions.documents = { documentIds, resolve, defaultDocumentId? }` を追加。`resolve(documentId)` が
    「documentId → 文書構成（`columnOrder` / `seedRows` / `persistenceDir` / `oplog` / `snapshotStore` / `initialDocument`）」を
    引く**引き当て（resolver）契約**で、v1 の実装は起動時の固定リストを引くだけでよい。将来の無限 Book 化は
    resolver の中身を差し替えるだけで到達する（公開 API・protocol・既存 consumer を変えない・ADR-0025）。
  - **接続が文書を名乗る**: `/ws?documentId=...`・`/config?documentId=...`。無指定は既定文書（`defaultDocumentId`＝
    省略時 `documentIds[0]`）。serve していない ID は **404** で拒否する。この documentId は将来の複数サーバー振り分けの
    routing キーを兼ねる。grid 側は `mount({ documentId })` 指定時に自動でこのクエリを付ける。
  - **起動時の検疫**: 復旧に失敗した文書だけを serve から外し、残りの文書で立ち上がる（診断 `document-quarantined`・error／
    `ServerInstance.quarantined` に理由付きで載る）。1 文書のデータ破損で全文書が道連れになる再起動ループを防ぐ。
    **単一文書構成（`documents` 未指定）の復旧失敗は従来どおり起動失敗**（0 文書での起動成功を装わない）。
  - `ServerInstance` に `documentIds`（serve 中の文書）・`quarantined`（検疫された文書）を追加。`connectionCount(documentId?)`
    は文書別／全体合計を返し、`submit(op, { actorId, documentId? })` は宛先文書を選べる（いずれも引数追加＝後方互換）。
  - **申告 documentId の検証**: join と各 `submitOperation` の envelope が接続先の文書と一致するかを検証する。
    複数文書構成・`?documentId=` 明示の接続は不一致で切断（close 1008）。従来の単一文書・無指定接続は**受理したうえで
    envelope をサーバー値へ正規化**して記録する（挙動は従来どおり・別文書 ID の entry が oplog へ入って次回起動の
    復旧を壊す経路だけを塞ぐ）。
  - 新しい診断コード: `document-quarantined`（error）・`document-unknown`（warn・未知 documentId の接続/設定取得を 404 で拒否）・
    `document-mismatch`（warn・申告 documentId が接続先と不一致。接続あたり 1 回）。
  - **単一文書構成は無変更で動く**（既存 consumer は `documents` を渡さない限り挙動・API とも従来どおり。全回帰 green）。
  - 公開 `.d.ts` snapshot 差分あり（型の追加のみ・既存シグネチャの破壊的変更なし）。

- **grid 貼り付け後の選択レンジ（Experimental・DD-038）**: 貼り付けが成立した直後に、**貼付範囲がそのまま選択される**
  （Excel 準拠。松下 生産納期 consumer の「どこに貼られたか分からない」指摘の解消）。利用者はどこへ何行×何列貼られたかを
  画面で確認でき、そのまま Delete で取り消す・貼り直すといった後続操作につなげられる。**公開 API の追加・変更はなく**
  （`.d.ts` snapshot 差分なし）、設定も不要で既定で効く**挙動変更**のみ（→「破壊的変更」節にも記載）。
  - **アクティブセルは貼付矩形の左上へ移る**。これは Excel 準拠であると同時に、選択レンジの不変条件
    （明示レンジは anchor === activeCell の間だけ存在する・DD-020-1）を満たすための要件でもある。右下から左上へ
    ドラッグして範囲選択した状態で貼ると、貼付アンカー（矩形の左上）と activeCell が別セルになるため。
  - **選択されるのは「貼り付け矩形」**であって「実際に書き込まれたセル」ではない。読み取り専用の行・列
    （`readOnlyRows` / `readOnlyColumns`）でスキップされたセルも、jagged な TSV（行ごとに列数が違う）で欠けた
    セルも矩形に含む＝歯抜けの選択にはしない。
  - **文書が変わらなかったときは選択も動かない**: 上限超過・はみ出し・空クリップボード（noop）に加え、
    読み取り専用により**全件スキップ**された場合も、選択・アクティブセルとも一切変更しない（「貼れた」という誤認を作らない）。
  - 1×1 の貼り付けでは明示レンジを作らない（従来どおり単一セル選択のまま＝見た目の変化なし）。
  - cut / copy / 範囲クリア（Delete）の選択挙動、および他クライアントの貼り付けを受信したときの自分の選択は**不変**。
    貼り付け後にリモートで行が挿入・削除された場合の再ベース（DD-021-3）も従来どおり動く。

- **grid 自由入力併存の選択式列（Experimental・DD-037）**: `columnTypes` の `{ type: 'select', options, allowFreeText: true }`
  で「**候補を出しつつ、候補外の値も入力できる**」列を提供する（Excel の入力規則リストでエラー停止を設定しない状態＝
  実務で最も多い使い方。松下 生産納期 consumer 駆動）。`allowFreeText` の意味を **commit 検証の厳格さだけ**に限定し、
  候補 UI の表示可否と分離した（→「破壊的変更」節）。
  - **候補を開く**: ダブルクリック／F2／Enter／Alt+↓（`allowFreeText:false` と同じキー体系）。▼ インジケーターも出る。
    ↑↓ でハイライト → Enter で候補を確定（既存 chokepoint 経由＝Undo・cell-commit・OCC は従来どおり）。
  - **入力中の絞り込み**: 自由入力併存列を**編集中**は、入力（IME 変換中を含む）の**前方一致**で候補リストが自動表示され
    絞り込まれる（大小文字は無視）。**候補 0 件になったら閉じる**＝自由入力の邪魔をしない。
    このリストは**キーを一切奪わない** passive な表示で、印字・IME・キャレット移動・Enter/Tab の確定はすべて従来の
    editor 経路のまま。ハイライトは付かない＝**Enter は入力文字列をそのまま確定する**（候補外でも通る）。
    候補の選択はクリックで行う（編集中の ↑↓ はキャレット移動のまま＝キーボードでの候補選択は Alt+↓ の候補表示から）。
  - editor-state-machine・ime-editing-session・`integration-editor` は**無改変**（I-3 維持）。`validateEditorCommit` も無改変
    （`allowFreeText:true` は従来どおり候補外を通し、`false` は従来どおり `value-not-allowed` で拒否する）。
- **grid 固定行列数 `frozenRowCount` / `frozenColumnCount`（Experimental・DD-036 C1）**: 先頭 n 行 / n 列を
  スクロール時に固定する（マトリクス型シートのラベル列。松下 納入計画 consumer 駆動）。**既定は 1／1**＝
  DD-036 以前のハードコード値と完全一致（未指定の consumer は無影響）。`0` で固定なし。両モード共通・mount 時固定・
  **view-local**（文書状態にしない＝共有化は `cell-format-sharing-design.md` のスコープ）。
  行数/列数を超える指定はクランプ。0 以上の整数以外は診断 `frozen-count-invalid` warn を出して既定 1 へ倒す
  （mount は成功する）。
- **grid 列単位の静的背景色 `columnBackgrounds`（Experimental・DD-036 C2）**: ColumnId→CSS color で**値によらない
  列全体の背景色**（非稼働日の網掛け等）を描く。`columnFormats`（値ベース・非空セルのみ）とは**別経路**で、
  **空セルも塗る**（pane 背景の直後・罫線の前に列バンドとして塗る＝罫線・選択・Presence は上に乗る）。
  同一セルに値ベース書式の背景があれば**値ベースが勝つ**。固定 pane の列にも効く。view-local・mount 時固定。
  未知列・空/空白のみの色は `column-types-invalid` で fail-fast（色文字列の妥当性は検査しない）。
- **grid 読み取り専用行 `readOnlyRows`（Experimental・DD-036 C3）**: RowId 配列で指定した行のセルを編集不可にする
  （`readOnlyColumns` の行版・両方指定なら和）。抑止（入口＝編集開始/Delete/ドロップダウン/カレンダー・常駐 textarea の
  `readOnly` 属性）／範囲スキップ（貼り付け・範囲クリア・cut は指定行だけスキップ＝TSV の行位置不変・診断
  `readonly-row-skipped`）／保証層（submit 直前で op 全体を破棄＝診断 `readonly-row-blocked`）は列版と同型。
  行挿入削除・setData・コピー・リモート受信反映は従来どおり。**未知 RowId は診断 `readonly-row-unknown` warn のみ**
  （行は初期データ到着前に検証できないため列の fail-fast とは扱いを分ける・初回描画後に 1 回判定）。
  **権限制御ではない**（サーバー側強制なし）。新規公開 error/conflict code なし。
- **grid 命令 API `scrollToColumn(columnId)`（Experimental・DD-036 C4）**: 指定列を最小スクロールで可視化する
  （`scrollToRow` の鏡像＝**縦スクロールは動かさない**・可視なら動かない・固定列は常に可視ゆえ無変更）。
  `setData`／行挿入削除の直後でも同期で成立する（DD-035 R6 の保留・同期 flush 機構を共有）。未知 ColumnId は診断
  `scroll-column-unknown` warn のみで no-op。
- **react props 4 点＋handle `scrollToColumn`（Experimental・DD-036）**: props へ `frozenRowCount`／`frozenColumnCount`／
  `columnBackgrounds`／`readOnlyRows`（grid 同名オプションへ 1:1 写像・識別系＝値変更で自動 remount・Record と行 ID 集合は
  キー順/並び順非依存で正準化）、handle へ `scrollToColumn`（未 mount は `handle-before-mount` warn）を追加した。
- **grid 日付列 `columnTypes` の `{ type: 'date', openOn? }`（Experimental・DD-035 R2）**: カレンダーのポップオーバーから
  LocalDate（`YYYY-MM-DD`・ADR-0012）を選んで確定する列タイプ（松下 生産納期 consumer 駆動）。
  - **手入力と併存**: 印字文字キーは従来どおり常駐 textarea の手入力を開始し `2026/7/31` → `2026-07-31` に正準化する
    （型は編集 UI の選択であって入力規則ではない＝非日付文字列の手入力は拒否しない）。
  - **開き方** `openOn:'dblclick'`（既定）=ダブルクリック/F2/Enter/Alt+↓/セル右端の 📅 アイコン、`'icon'`=📅/Alt+↓ のみ。
    表示中は ←→↑↓（日）・PageUp/Down（月）・Enter 確定・Esc/Tab 取消・「今日」「クリア」（blank）。
  - 確定は既存 chokepoint（`submitSetCells`）へ流す＝Undo・cell-commit・OCC（開いた時点で beforeRevision 凍結）が既存経路で成立。
    editor-state-machine・ime-editing-session は無改変（カレンダーは listbox と同方式の別 DOM・focus は textarea のまま）。
  - `readOnly`／`readOnlyColumns` の列では開かない。`openOn` 不正値は `column-types-invalid` で fail-fast。
- **grid 読み取り専用列 `readOnlyColumns`（Experimental・DD-035 R4）**: ColumnId 配列で指定した列のセルを編集不可にする
  （列タイプと直交・両モード共通・mount 時固定）。
  - **抑止（入口）**: 編集開始（印字キー・F2・ダブルクリック・IME）／Delete・Backspace／選択式ドロップダウン／日付カレンダー。
    アクティブセルが指定列にある間、常駐 textarea は `readOnly` 属性（実 IME 物理遮断）＋編集 DOM イベントの dispatch 抑止。
  - **範囲操作**: 貼り付け・範囲クリア・cut のクリアは指定列のセルだけ**スキップ**して他列へ適用（TSV 列位置不変・全件スキップは
    no-op・診断 `readonly-column-skipped`）。**保証層**: 指定列への変更を含む SetCells は submit 直前で op 全体を破棄
    （診断 `readonly-column-blocked`）。
  - 維持: 範囲選択・コピー・スクロール・リサイズ・link-open・行挿入削除・setData・リモート受信反映。**権限制御ではない**
    （サーバー側強制なし）。未知列・重複は `column-types-invalid` で fail-fast。新規公開 error/conflict code なし。
- **grid 命令 API `scrollToRow(rowId)` / `setActiveCell(rowId, columnId)`（Experimental・DD-035 R6）**: 指定行の可視化
  （最小スクロール・横不変）とアクティブセル移動（クリック同経路＝編集中は確定して移動・ポップアップを閉じ・textarea へ focus）。
  `setData`／`insertRows` の**直後**でも同期で成立する（行 Axis 未再構築ならその場で再構築してから適用・初回描画前のみ保留）。未知 ID は診断 warn
  （`scroll-row-unknown`／`active-cell-unknown`）のみで no-op。
- **react `NanairoSheetViewHandle` の命令 API 4 点＋列スキーマ props 6 点（Experimental・DD-035 R7）**: handle へ
  `insertRows`／`deleteRows`／`scrollToRow`／`setActiveCell`（GridInstance 直結・未 mount は `handle-before-mount` warn）を追加。
  props へ `columnTypes`／`columnFormats`／`columnCaptions`／`columnDisplayFormats`／`readOnly`／`readOnlyColumns`
  （grid 同名オプションへ 1:1 写像・識別系＝値変更で自動 remount）を追加した（DD-027/033 の列スキーマ系が React Facade から
  到達不能だったギャップの解消）。
- **grid 表示専用モード `readOnly`（Experimental・DD-033-1）**: mount オプション1点（両モード共通・mount 時固定）で
  文書を一切変更できない閲覧専用グリッドを提供する（明細閲覧ビュー DD-033 の第1子）。
  - **2層抑止**: 入口（編集開始〔キー入力・F2・ダブルクリック・IME〕・paste/cut・Delete/Backspace クリア・
    行挿入削除〔ショートカット・公開 API `insertRows`/`deleteRows`〕・Undo/Redo・選択式ドロップダウン）＋
    chokepoint（SetCells 系 submit の単一防衛線）で文書 Operation 送信ゼロを保証する。
  - **閲覧系は維持**: 範囲選択・コピー（TSV は従来と同一）・スクロール・列幅行高リサイズ・auto-fit・link-open・
    presence 送信。`setData` は許可（閲覧データの差し替え手段）。
  - 共同編集モードでは**受信反映のみ**。**権限制御ではない**（サーバー側強制なし・アクセス制御は利用側責務）。
  - 診断: 抑止時 `readonly-blocked` info・mount 時 `readonly-mode` info・非 boolean 指定は `readonly-invalid` warn
    （新規公開 error code・新規イベントなし）。
- **grid 列見出しキャプション・数値/日付表示書式（Experimental・DD-033-2）**: `columnCaptions`
  （ヘッダー A/B/C を業務名へ置換描画・自ヘッダーセル幅で fitText クリップ）と `columnDisplayFormats`
  （number=`{ grouping?, decimals?, percent?, prefix?, suffix? }`・date=`YYYY`/`MM`/`DD`/`HH`/`mm`/`ss` トークンの
  パターン文字列）を追加した（明細閲覧ビュー DD-033 の第2子。両モード共通・mount 時固定）。
  - **Canvas 描画テキストのみ**を整形する view-local 機能: コピー TSV・cell-commit・setData round-trip・編集ドラフト・
    `columnFormats` の match はすべて raw のまま＝**表示文字列契約は不変**。
  - number は数値形 raw のみに適用し**文字列ベース十進整形**（half-up・2進誤差なし）。date は ISO 2形
    （`YYYY-MM-DD`／`YYYY-MM-DD[T|空白]HH:mm(:ss)`）のみ受理（タイムゾーン非経由）。非該当 raw は素通し。
  - 併用: `wrapColumns` 同一列・リンク列は fail-fast。選択式列は許可（候補・検証は raw のまま）。auto-fit は
    書式済みテキスト幅＋キャプション幅で列幅を決める（描画と測定の一致）。
  - **fail-fast 追加**: 新公開 error code **`column-display-invalid`**（phase=`config`。未知列・空キャプション・
    `decimals` 範囲外・不正 pattern・wrap/link 併用）。共同編集モードでの全クライアント設定一致は利用側責務。
  - Excel 書式文字列互換・Intl ロケール書式・数値シリアル日付・2段ヘッダーは v1 対象外（拡張点メモ）。
- **grid セル書式モデル（背景色・バッジ・auto-fit・Experimental・DD-027-3）**: 利用側供給の「値→書式マッピング」による
  **view-local** なセル書式描画を追加した（親④・列タイプ体系 DD-027 の第3子）。
  - **公開型 `GridColumnFormatRule` / `GridCellFormatStyle`（`columnFormats` の値・export）**: ルールは
    `{ match: string | string[], style: { cellBackground?, textColor?, badge?, badgeColor? } }`。`match` はセル
    **表示文字列の完全一致**（v1。範囲/正規表現/callback・静的列色は対象外＝P-07 拡張点メモ）。core の値モデル
    （CellScalar）・protocol・snapshot は無変更（文書状態は変えない＝view-local）。
  - **新 mount オプション `columnFormats`（両モード共通・mount 時固定）**: `Record<ColumnId, GridColumnFormatRule[]>`。
    mount 時に「列→値→style」Map へプリコンパイルし、描画ホットパス（可視非空セル×毎フレーム）は O(1) lookup にする。
    書式は **非空セルのみ**に付く（空セル・非一致値・未指定列は現行描画と完全一致）。
  - **描画**: 背景色はセル矩形から罫線幅ぶん inset して文字より先に塗る（罫線・選択枠を保存・1 pass 維持）。`badge:true` は
    値を丸角チップ（badgeColor 塗り＋textColor 文字・単行 fitText クリップ）で描き、**右隣へオーバーフローしない**
    （リンク列と同じ裁定）。`textColor` は数値既定色より優先（右寄せ等の配置は維持）。
  - **ダブルクリック auto-fit（C級）**: 列境界のダブルクリックで列幅を内容（列内の最長表示文字列＋ヘッダーラベル幅＋
    パディング・clamp 20〜2000px）へ合わせ、`layout` イベントを発火する（DD-012-4 D2 の利用側保存契約を維持）。
    **wrap 列は対象外**（診断 info・無変更）。走査は **10,000 非空セルで打ち切り**（それまでの最大値を採用・診断 info）。
  - **fail-fast 追加**: 不正 `columnFormats`（未知列・空ルール配列・空 match〔空配列/空文字〕・同一列内の match 重複）は
    mount 時に公開 `error`（phase=`config`・`code: 'column-types-invalid'`）で通知し配線しない（`columnTypes` と同経路）。新規 reject 語彙・
    新規イベントなし（auto-fit は既存 `layout`）。共同編集モードでの全クライアント設定一致は利用側責務（値は string のまま）。
  - **共有化（Operation 化・snapshot 拡張）は設計文書のみ**: `doc/plan/cell-format-sharing-design.md` に FormatOperation の
    形・snapshot/hash/OCC 拡張方針・発火条件と実装子DD採番手順を記載（実装は共同編集採用案件の確定で採番＝親④・発火条件付き）。
- **grid ハイパーリンク列（クリック→link-open・Experimental・DD-027-2）**: 列単位でセルクリックを「詳細画面への遷移材料」として
  利用側へ通知するハイパーリンク列を追加した（親③・列タイプ体系 DD-027 の第2子）。
  - **公開型 `GridLinkColumnType { type: 'link'; defaultOpen?: boolean }`（`columnTypes` の値・`GridColumnType` union へ追加・export）**:
    値は string 1本（表示テキスト＝URL または任意テキスト）。core の値モデル（CellScalar）・protocol・snapshot は無変更。
  - **新イベント `link-open`（両モード共通）**: `{ type: 'link-open'; rowId: string; columnId: string; value: string }`。リンク列の
    非空セルをクリック（押下→同一セルで離す・単クリック）すると発火する。**SDK は navigate しない**（利用側が rowId/columnId/value を
    受けて SPA 内遷移や詳細表示を実装する＝責務境界）。クリック時の activeCell 移動は従来どおり並行して起こる（選択を奪わない）。
  - **発火しないクリック（既存 UX を保存）**: セルをまたぐドラッグ（レンジ選択）・Shift+クリック（レンジ拡張）・空セル・
    編集/変換（IME）中のクリック・キーボード/タッチ（対象外）では発火しない。dblclick 編集の 1 打目でのみ 1 回発火する
    （2 打目では発火しない）。既存の pointerdown/選択/編集/IME 裁定は無改変（候補追跡方式の上乗せ＝T1 非該当）。
  - **`defaultOpen:true`（opt-in・既定 false）**: `link-open` に加えて SDK が **絶対 http/https URL のみ**
    `window.open(value, '_blank', 'noopener,noreferrer')` で開く。`javascript:`/`data:`/相対/非 URL は open せず診断 warn
    （`link-open` イベント自体は defaultOpen の成否に関わらず常に発火）。
  - **描画**: リンク列の非空セルはリンク色（#1a73e8 系）＋下線・**自セル内 fitText クリップ**で描く（右隣へオーバーフローしない
    ＝クリック領域と描画を一致）。数値に解釈される値もリンク列ではリンク描画を優先する（表示文字列は不変）。hover で cursor:pointer。
  - **fail-fast 追加**: リンク列と `wrapColumns`（折り返し）の併用は描画契約が両立しないため mount 時に公開 `error`
    （phase=`config`・`code: 'column-types-invalid'`）で通知し配線しない（`column-types-invalid` の対象事由に「リンク×wrap 併用」を追加）。
  - 新規 reject 語彙なし（defaultOpen の不正 URL は診断 warn のみ）。共同編集モードでの全クライアント設定一致は利用側責務（値は string のまま）。
- **grid 選択式入力列（列タイプメタ・Experimental・DD-027-1）**: 列単位で「決められた値だけ選択入力できる」選択式列を追加した。
  - **公開 mount オプション `columnTypes`（両モード共通・mount 時固定・`wrapColumns` と同運用）**:
    `Readonly<Record<string, GridColumnType>>`（ColumnId 文字列→列タイプ）。現状は選択式のみ＝
    `GridSelectColumnType { type: 'select'; options: readonly string[]; allowFreeText?: boolean }`。`GridColumnType`/`GridSelectColumnType`
    を公開型として export した。列タイプは **grid 層のメタ**で、core の値モデル（CellScalar）・protocol・snapshot は無変更（値は string のまま）。
  - **編集 UX**: 選択式列（`allowFreeText:false`・既定）のセルで dblclick / F2 / Enter / Alt+↓ / 印字文字 → 常駐 textarea 編集ではなく
    候補ドロップダウン（listbox・現値ハイライト）が開く。↑↓ + Enter または候補クリックで確定し、既存 chokepoint 経由で SetCells 1 件を
    確定する（共同編集=他クライアント反映・単独モード=`cell-commit` 発火・Undo で戻せる）。Esc / 外クリックで取消（文書無変更・focus は
    常駐 textarea のまま）。アクティブセルが選択式列のとき ▼ インジケーターを表示する。IME 経路（editor-state-machine・常駐 textarea・
    composition）は**無改変**（横取りは mount-controller の既設 hook のみ・composition 中は必ず非消費）。
  - **検証は editor 経路（IME/textarea 確定・ドロップダウン）の commit 直前だけ**: `allowFreeText:false` の選択式列へ候補外の値を editor 経路で
    確定すると **未 submit**（文書無変更）＋公開 `rejected`（`code: 'value-not-allowed'`・`operationId` 空文字）＋診断（拒否値を含む・単独モードは
    診断のみ）で通知する（サイレント失敗なし）。`allowFreeText:true` の列は候補外も従来どおり確定できる。
  - **paste / setData / リモート由来の非候補値は検証されず保持・表示される**（拒否しない＝データ非破壊・収束優先）。
  - **fail-fast**: 不正な `columnTypes`（未知列・候補 0 件・重複候補・未対応 type）は mount 時に公開 `error`（phase=`config`・
    `code: 'column-types-invalid'`）で通知し配線しない。
  - registry（ColumnTypeRegistry）は **Internal**（consumer 向けの登録 API は公開しない）。共同編集モードでの全クライアント設定一致は
    利用側責務（値は string のままゆえ文書 hash・収束は乖離しない）。動的候補供給（callback/Promise）は拡張点メモのみ（P-07 材料・未実装）。
  - **公開語彙追加**: `GRID_ERROR_CODES` に `column-types-invalid`、`GRID_CONFLICT_CODES` に `value-not-allowed`（一覧は error-codes.md）。
- **server-hono consumer 統合の 3 つの口（Experimental・DD-026・DD-026-1〜3）**: 共同編集サーバーを利用側の DB と認証につなぐ公開 API を追加した
  （公開型は `Serve*`・内部 package の型を露出しない。quick-start §3b）。
  - **U1 永続化ストアの差し替え（DD-026-1）**: `serve({ oplog, snapshotStore })` に利用側実装（例: Postgres）を渡せる（両方同時指定が必須・
    `persistenceDir` とは併用不可）。`append` 解決＝durable の契約はファイル永続化と同じ。**`initialDocument`**（snapshot も操作ログも無い
    ときだけ呼ばれ、結果が document@0＝revision 0。ストア指定時は snapshot@0 を保存してから listen。`seedRows` とは併用不可）。
    - 付随変更: **persisted snapshot format v2**（checksum を深いキー順ソートで正準化＝jsonb 等キー順を保持しない保存先でも検証可能。
      v1 ファイルは旧算法で読める＝既存 `persistenceDir` はそのまま使える）／**非空 document@0 への fresh join は bootstrap@0 を送る**
      （空文書@0 は従来どおり送らない。クライアントは committed 0 かつ未 bootstrap のときだけ受理）。
  - **U2 認証フック（DD-026-2）**: `serve({ authenticate })`。WebSocket upgrade 時に `{ url, headers }` を受けて `{ actorId, displayName } | null`
    を返す。null は 401・throw は 500 で接続拒否。受理後は envelope の `actorId`・presence の `userId`/`displayName` をサーバーが上書きする
    （申告は無視。`clientId` は申告維持）。診断コード `auth-rejected`（warn）/`auth-error`（error）を追加。未指定なら従来どおり。
  - **U3 サーバー起点操作（DD-026-3）**: `ServerInstance.submit(setCells, { actorId })`。通常の受理経路（revision 付与・全接続へ配信・永続化）を
    通り、`clientId: 'server'`（予約語）で記録される。reject（OCC 等）は結果（`status: 'rejected'`・`code`）で返し、durable 失敗・stop 後は
    Promise reject。利用者の Undo 対象にならない。
  - 公開 .d.ts snapshot 更新済み（追加のみ・破壊的変更なし・migration guide 不要）。
- **grid 行操作の収束・UI 状態整合・性能（Experimental・DD-021-2/DD-021-3）**: 行 Insert/Delete を共同編集で安全にする層を追加した。
  - **収束保証（DD-021-2）**: 同一アンカーへの同時 Insert はサーバー受付順で**両方の行を保持**して全クライアント収束（意図順は非保証・reject しない）。
    削除済み行への SetCells は既存 `rejected`（`row-unavailable`/`cell-conflict` 系）経路で通知（サイレント上書きなし）。再 Delete は冪等。
    reconnect（offline 中の行操作を含む）後も catch-up で収束・二重適用なし。protocol・server・IME 状態機械は無変更。
  - **K4=IME 編集中の対象行削除（DD-021-2・挙動変更）**: 従来（Alpha/DD-005）は削除受信で**編集を即時中断しドラフトを内部退避**していたが、
    **編集継続**（draft/textarea/composition 非破壊・行消失インジケーター表示）へ変更した。退避は利用者が**確定（commit）した時点**で行い、
    公開 `rejected` イベント（`code: 'row-unavailable'`・`operationId` 空文字）＋診断 `draft-diverted` で通知する（単独モードは診断のみ）。
  - **K3=選択・activeCell の再ベース（DD-021-3）**: リモート/ローカルの行 Insert/Delete 後、activeCell・選択レンジ（ドラッグ中含む）・
    Enter/Tab 移動先が**行実体（RowId）を追従**する（削除行は最近傍生存行〔下優先→上〕へ縮退・生存行皆無で選択解除）。編集/変換中は
    editingTarget が追従（I-3 維持）。
  - **P2-1 性能是正（DD-021-3）**: 単一行 Insert 連発の Θ(N²)（slot 採番の全走査）を O(1) 採番へ是正。実測: 50,000 行文書＋Insert×1,000=
    合計 128ms（目標 2s）・per-op p95 0.186ms（目標 5ms）・bulk 10,000 行 2.6ms・replay 決定性維持。回帰ガードを CI 常設。
  - Undo との整合: 削除行に触れる Undo/Redo エントリは実行前に生存検査で拒否・スタックから除去＋既存 `undo-blocked`/`redo-blocked` 通知
    （行操作自体の Undo は対象外＝計画書 §15.3 MVP後）。
- **grid 行操作 公開 API（Experimental・DD-021-1）**: 行 Insert/Delete を利用者機能として公開した。
  - **公開 API**: `GridInstance.insertRows({ afterRowId: string | null; count?: number })`（`afterRowId` 直後へ `count` 行〔既定 1〕挿入・
    `afterRowId=null` で先頭）／`GridInstance.deleteRows(rowIds: readonly string[])`（実在行のみ tombstone 化・重複/非現存は無視）。
    いずれも**同期 throw しない**（既存 API 流儀）。新 RowId は `crypto.randomUUID` で採番する。
  - **新イベント `row-structure-change`（両モード共通）**: `{ type: 'row-structure-change'; change: GridRowStructureChange }`。
    `GridRowStructureChange = { kind: 'insert'; afterRowId: string | null; rowIds: readonly string[] } | { kind: 'delete'; rowIds: readonly string[] }`。
    ローカル行操作の楽観適用時に発火する。**単独グリッドモードではこれが行構造の保存材料**（`cell-commit` はセル値専用のまま）。
    共同編集モードでも発火するが行構造の永続化はサーバー責務（通知のみ・grid は書き戻さない）。他クライアント起因の通知・選択再ベースは後続（DD-021-2/3）。
  - **Excel 準拠ショートカット**: `Ctrl+Shift+'+'`=アクティブ行の**上**へ 1 行挿入・`Ctrl+'-'`=選択範囲（無選択時は activeCell）の行削除。
    **Navigation 位相かつ非 composing のときだけ**グリッド化し、Editing/Composing 中はブラウザ既定へ委譲する（IME 非干渉・I-3・状態機械へ遷移追加なし）。
  - **削除時の activeCell 縮退**: 自分の削除でアクティブ行が消えたら最近傍生存行（下優先→上）へ移動・選択は生存行へ縮退（生存行皆無なら選択解除）。
  - **公開語彙追加**: `GRID_CONFLICT_CODES` に `'row-anchor-unknown'`（insert の未知アンカー）・`'row-count-invalid'`（count が **1〜100,000**
    の整数でない＝上限は SetCells セル数上限と同値の実行前ガード）・`'row-delete-empty'`（delete 対象が空/全て非現存）を追加（いずれも
    submit 前拒否＝`GridConflict.operationId` は空文字・共同編集モードのみ `rejected` 発火／単独モードは診断のみ）。既存コードの意味変更なし
    （union 追加のみ）。公開 .d.ts snapshot 更新済み（破壊的変更なし）。
  - **境界**: boot 未完了時は黙って無視（`setData` と異なり保留適用しない）。接続終端（`connectionState()==='stopped'`）後は no-op（診断のみ・
    同期 throw しない）。
- **grid Undo/Redo（Experimental・DD-020-3）**: 確定単位（1 利用者操作＝1 SetCells＝セル確定/貼り付け/cut/範囲クリア）の Undo/Redo を
  **クライアント主導・補償 SetCells**（ADR-0024・protocol 変更なし）で提供した。単独・共同の両モードで同一機構（`submitLocalOperation` 経由）。
  - **キーバインド**: `Ctrl/Cmd+Z`=Undo・`Ctrl+Y`/`Ctrl+Shift+Z`/`Cmd+Shift+Z`=Redo。**Navigation 位相かつ非 composing のときだけ**グリッド
    Undo/Redo 化し、Editing/Composing 中はブラウザ既定（textarea 内テキスト undo）へ委譲する（IME 非干渉・I-3）。
  - **スタック仕様**: 深さ 100（超過は古い順に破棄）・**自分の操作のみ**・セッション内（reload で消える・永続化しない）・pending 中は ACK まで Undo 不可・
    新規通常操作で Redo スタック破棄。
  - **競合時（R-07 対策）**: 補償 SetCells は「自分の最後の確定 revision」を beforeRevision に使い、他者が対象セルを後続変更していれば OCC
    （`stale-cell-revision`）で**全体 reject**（強制 Undo せずサイレント上書きを防ぐ）。単独モードでは OCC 競合が起きないため常に成立する。
  - **公開語彙追加**: `GRID_CONFLICT_CODES` に `'undo-blocked'`（Undo の補償 op が OCC で全体 reject）・`'redo-blocked'`（Redo の補償 op が
    OCC で全体 reject）を追加（いずれも `GridConflict.operationId` は補償 op の ID）。既存コードの意味変更なし（union 追加のみ）。公開 .d.ts snapshot 更新済み。
  - 単独モードの Undo/Redo は cell-commit（SetCells batch 単位）を発火し利用側保存契約（DD-024）と整合する。
- **grid clipboard copy/cut/paste（Experimental・DD-020-2）**: 常駐 textarea の ClipboardEvent を主経路に、Navigation 位相の
  copy/cut/paste をグリッド Command として提供した（Editing/Composing 位相はブラウザ既定＝textarea 内テキスト編集・IME 非干渉）。
  - **copy**: 選択範囲（未選択時は activeCell 単一）の表示文字列を TSV（text/plain）で書き出す（タブ/改行/`"` を含むセルのみ引用）。
  - **cut（親④）**: copy＋即時範囲クリア（1 原子 SetCells・移動セマンティクスにしない）。クリアが上限超過なら cut 全体を拒否。
  - **paste**: text/plain を TSV 解析し、**matrix 1×1 かつ複数セル選択なら選択範囲全体へ敷き詰め**／それ以外は選択左上
    アンカーから matrix サイズで貼り付ける。各セルは `parseCellInput` で number/date/string へ変換し、セル単位 beforeRevision 付きの
    **1 原子 SetCells**（全成功/全失敗＝OCC）で適用する。列数不整合 TSV の欠けセルは変更対象に含めない（skip）。
  - **公開語彙追加**: `GRID_CONFLICT_CODES` に `'paste-too-large'`（貼り付けセル数が上限 100,000 超過→実行前拒否）・
    `'paste-out-of-bounds'`（貼り付け矩形が行/列端を越える→全体拒否＝切り捨てない）を追加（いずれも submit 前拒否＝
    `GridConflict.operationId` は空文字）。既存コードの意味変更なし（union 追加のみ）。公開 .d.ts snapshot 更新済み。
  - TSV parser/serializer は `@nanairo-sheet/core`（`parseClipboardText`/`serializeMatrix`・純関数・依存ゼロ）。
- **grid 矩形範囲選択・範囲クリア（Experimental・DD-020-1）**: ドラッグ／Shift+クリック／Shift+矢印による矩形範囲選択と、
  範囲 Delete（範囲内の非空セルを 1 つの原子的 SetCells で blank 化・セル単位 beforeRevision 付き＝OCC で全成功/全失敗）を追加した。
  - 上限: 範囲セル数が **100,000** を超える範囲クリアは実行前拒否し、`rejected` イベント（下記 `range-too-large`）で通知する
    （選択は維持され縮めて再実行できる）。範囲クリアの Undo は DD-020-3 まで提供されない（既知制約）。
  - **公開語彙追加**: `GRID_CONFLICT_CODES` に `'range-too-large'` を追加（クライアントが submit 前に拒否する実行前検査。
    `GridConflict.operationId` は空文字＝未 submit）。既存コードの意味変更なし（union 追加のみ・未知コードは従来どおり
    `'unknown'` フォールバック契約）。公開 .d.ts snapshot 更新済み（破壊的変更なし）。
  - IME 不変（I-3/CG-1）維持: 選択操作・範囲 Delete は editor-state-machine の前段（純関数裁定）で消費し、
    composition 中・編集中は一切消費しない（状態機械・textarea の value/selection/DOM 親は無変更）。
- **grid Excel風テキスト表示（Experimental・DD-012-5）**: セル文字の Excel 風表示を追加した。
  - **オーバーフロー（描画のみ・データ不変）**: 左寄せ描画の文字列セルは、右隣の連続空セルへはみ出して全文表示される。
    右隣に非空セルが来る手前・pane（固定行列）境界・viewport clip で止まり、収まらなければ末尾を `…` で省略する。数値（右寄せ）は対象外。
    可視範囲の左外にあるはみ出し元も、行ごとに最大 **20 列**遡って描画する（性能予算優先の境界）。
  - **折り返し＋自動行高**: `GridMountOptions.wrapColumns?: readonly string[]`（ColumnId 文字列の配列）を追加。指定列のセルは
    はみ出さずセル内で**文字単位**（CJK 前提）に折り返し、折り返しで収まらない行は必要な高さへ**自動拡張**される（値の短縮・削除で自動縮小）。
    **手動リサイズ済みの行は手動値を優先**（Excel 同様）。自動行高は環境・フォントで再現される導出値のため **`layout` イベントには含めない**
    （利用側が保存するのは手動 override のみ）。wrap 列指定は mount 時固定（実行時切替は Stage 2）。
  - IME 不変（I-3）維持: 自動行高の変化でも textarea の value/selection/DOM 親には触れず、配置（place）のみを更新する。
- **grid 列幅・行高リサイズ（Experimental・DD-012-4）**: 列ヘッダー右端／行ヘッダー下端の境界ドラッグで列幅・行高を変更できる
  （±4px の掴み代・`col-resize`/`row-resize` カーソル・最小 列20px/行16px・最大 2000px でクランプ）。設定は **view-local**
  （他ユーザーへ即時同期しない）。
  - `GridMountOptions.columnWidths?: Readonly<Record<string, number>>`（ColumnId 文字列→px・初期 override）を追加。
  - `GridMountOptions.rowHeights?: Readonly<Record<string, number>>`（RowId 文字列→px・初期 override）を追加。
  - `GridEvent` に `{ type: 'layout'; columnWidths: Record<string, number>; rowHeights: Record<string, number> }` を追加。
    境界ドラッグ確定時（pointerup）に発火し、**既定値と異なる列/行だけ**（override のみ）を含む。利用側はこれを保存し、次回 mount の
    `columnWidths`/`rowHeights` へ渡すと F5 リロードで復元できる（保存先を共有にすれば他ユーザーへも反映）。
  - IME 不変（I-3）維持: リサイズの pointer 操作は編集状態機械へ流さず、変換中でも textarea の value/selection/DOM 親に触れない。

### Fixed

- **他ユーザーの Presence 枠・名前タグが固定ペインへはみ出す不具合（DD-041）**: `frozenColumnCount ≥ 1` /
  `frozenRowCount ≥ 1` で、**他ユーザーの activeCell が固定帯の裏へ回った位置にあると、その枠と名前タグが
  固定行・固定列の上へ重なって描かれていた**。枠とタグだけが「ヘッダーを除いた全セル領域」の単一 clip で
  描かれており、固定帯の裏のセル矩形がそのまま固定ペインの内側に落ちていた。選択範囲ハイライトと同じく
  pane ごとの clip で描くよう修正した（DD-039 と同根・別箇所）。
  - **表示のみの不具合**で、値・編集・計算には影響していなかった。Presence の**選択範囲ハイライトは元から正しく**、
    自分の選択枠・ドラッグ枠も pane 分割済みで無変更。
  - **名前タグは pane 境界で欠ける**（枠と同じ clip に入るため）。viewport 上端では従来から同じ欠け方をしており、
    固定境界でも見え方が一貫する。
  - **公開 API の追加・変更はない**（`.d.ts` snapshot 差分なし）。`frozenRowCount` / `frozenColumnCount` が
    0 のときの描画は従来と完全に同一（clip 矩形・描画座標とも一致）。

- **固定ペインのヘッダーにスクロール側の見出しが重なる不具合（DD-039）**: `frozenColumnCount ≥ 1` で横スクロールすると、
  固定帯の裏へ回ったスクロール列の**列見出しが固定列の見出しの上へ描かれ**、固定列のラベルが読めなくなっていた。
  `frozenRowCount ≥ 1` の縦スクロールでも行番号帯で同じことが起きていた（**固定行の既定値 1 のまま**の consumer で発生）。
  ヘッダー帯をセル本体と同じく pane 境界で clip するよう修正した（固定境界をまたぐ見出しは境界で切れる）。
  - **表示のみの不具合**で、値・編集・計算・ヒットテストには影響していなかった（セル本体は pane ごとに clip 済み）。
  - **公開 API の追加・変更はない**（`.d.ts` snapshot 差分なし）。`frozenRowCount` / `frozenColumnCount` が
    0 のときの描画は従来と同一（入れ子の clip を張らない）。

### Changed（破壊的変更・Experimental 0.x）

- **grid 貼り付け後に選択レンジとアクティブセルが動くようになった（DD-038）**: 従来の貼り付けは文書を書き換える
  だけで選択に触れなかったが、成立した貼り付けの後は**貼付範囲が選択され、アクティブセルが矩形の左上へ移る**。
  - **公開 API の追加・変更はない**（`.d.ts` snapshot 差分なし）。設定で無効化する手段も設けていないため、
    tarball を更新すると自動的に新挙動になる。
  - **影響**: 貼り付け直後のアクティブセル位置を前提にしたキーボード操作（貼り付け → 矢印キーで移動、など）の
    起点が変わりうる。文書状態・protocol・snapshot・cell-commit イベント・コピー TSV は**一切変わらない**
    （選択という view-local な状態だけの変更）。
  - **拒否・noop・読み取り専用による全件スキップでは従来どおり選択は動かない**（文書無変更なら選択も無変更）。

- **grid `columnTypes` の `allowFreeText: true` で候補ドロップダウンが出るようになった（DD-037）**: 従来は
  `allowFreeText: true` の選択式列で候補 UI が**一切出ず**（ドロップダウン・▼ インジケーターとも）、実質プレーン
  テキスト列と同じだった。DD-037 で「候補 UI を出すか」と「候補外の commit を許すか」を分離した結果、
  `allowFreeText: true` でも候補 UI が出る。
  - **公開 `.d.ts` の記載範囲では契約変更ではない**（`allowFreeText` の doc comment は候補外 commit の可否だけを
    約束しており、候補 UI の表示可否には言及していなかった）。ただし**実挙動が変わる**ため破壊的変更として記録する。
  - **影響**: `allowFreeText: true` を「候補を隠す」目的で使っていた consumer は、ダブルクリック／F2／Enter／Alt+↓ で
    候補が開き、編集中に前方一致の候補リストが出るようになる。**commit の可否・文書状態・protocol・snapshot・
    コピー TSV は一切変わらない**（表示と編集 UI だけの変更）。
  - **`allowFreeText: false`（既定）の挙動は完全に不変**（候補のみモード＝候補外は `value-not-allowed` で拒否）。
  - 現時点で「候補を出さない選択式列」の設定は提供しない（要求が出たら registry の `showsSuggestions` だけが分岐する）。

## [0.1.0-alpha.0] — 2026-07-14（DD-017）

初回の Alpha 配布版。配布 closure = `@nanairo-sheet/{grid,server-hono,core,types,collab,render,selection,ime,server}`（9 package）。
`formula` は Alpha 配布 closure 外（現行 Facade の実行時依存でないため未配布・版据え置き）。

### Added

- **配布**: pack tarball closure 方式の正式化（決定事項A）。`scripts/release/build-release.sh`（再現 build ゲート＝typecheck/lint/test →
  9 tarball → manifest〔版数・sha256・生成コミット・channel=alpha〕）。`scripts/consumer-app.sh` は `RELEASE_VENDOR_DIR` で配布成果物経由の
  スモークに対応。
- **版採番**: 配布 closure 9 package を `0.1.0-alpha.0` へ採番（従来 `0.0.0`）。
- **診断（grid）**: `GridEvent` の `error` / `rejected` に**安定した公開エラーコード**を付与（`GRID_ERROR_CODES` / `GRID_CONFLICT_CODES`）。
  内部 `RejectCode` を素通しせず公開語彙へ写像（R7）。未知コードは `unknown` フォールバック。一覧は `doc/DD/DD-017/error-codes.md`。
- **診断（grid）**: `GridMountOptions.onDiagnostic`（debug logging hook・opt-in・既定無出力）を追加。`GridDiagnostic` / `GridDiagnosticLevel` /
  `GridDiagnosticHook` を公開。
- **診断（server-hono）**: `ServeOptions.onDiagnostic`（opt-in・既定無出力・`serve-started`/`serve-stopped`）を追加。`ServeDiagnostic` /
  `ServeDiagnosticLevel` / `ServeDiagnosticHook` を公開。
- **文書**: `doc/quick-start.md`（consumer 向け Quick Start）・`CHANGELOG.md`（本ファイル）を新設。

### Changed（破壊的変更・Experimental 0.x）

- **grid `GridEvent` error**: `code: GridErrorCode` を**必須追加**（`config-unavailable` / `config-invalid` / `connect-failed` / `runtime-fault`）。
  既存の `phase` / `message` は不変。error を読むだけの consumer は影響なし（フィールド追加）。
- **grid `GridConflict.code`**: 型を `string`（内部 `RejectCode` 素通し）から公開語彙 `GridConflictCode` へ変更し、**任意（`code?`）から必須（`code`）へ**。
  値は写像後の安定コード（例 `stale-cell-revision` → `cell-conflict`）。生の内部コードに依存していた consumer は写像表（`error-codes.md`）で追随する。

### Notes

- **Tier 1 対応環境**: Windows Chrome / Edge のみ（ADR-0015 D2・CG-4）。他 OS / ブラウザは対象外（明示・非検証）。
- **配布形態**: TS ソース配布を継続（`main: ./src/index.ts`）。consumer は TS を透過コンパイルできるビルド環境（vite 等）が前提。dist ビルド配布は Stage 2。
- **registry 昇格**: private registry publish は Stage 2/子DD（package.json に `publishConfig` を足し `npm publish --tag alpha` へ切替可能な形で据え置き）。
