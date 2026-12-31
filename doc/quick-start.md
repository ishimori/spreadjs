# Quick Start — @nanairo-sheet Alpha（社内SDK・Stage 1）

新規 consumer が `@nanairo-sheet/grid`（Canvas 描画・共同編集グリッド）と `@nanairo-sheet/server-hono`（同期サーバー）を
組み込み、**serve → mount → 日本語入力**まで到達するための最小手順。実証済み経路は `consumer-app/`（vanilla TS）で、
`bash scripts/consumer-app.sh` が本手順を機械再現する。

> ⚠️ Experimental `0.x`（ADR-0015）。長期後方互換は非保証。破壊的変更は `CHANGELOG.md` に記録する。

## 前提条件

- **Node.js 22 以上**（`engines.node: ">=22"`）。
- **Tier 1 対応環境のみ**: Windows Chrome / Edge（Chromium）。他 OS / ブラウザは対象外・非検証（ADR-0015 D2・CG-4）。
- **TS ビルド環境が必須**: 配布は **TS ソース配布**（`main: ./src/index.ts`）。consumer は TS を透過コンパイルできる
  バンドラ（**vite** 等）を用意すること（dist ビルド配布は Stage 2）。

## 1. 配布成果物の取得（pack tarball closure）

private registry は使わない（決定事項A）。SDK 提供側で配布成果物を生成する:

```bash
bash scripts/release/build-release.sh      # typecheck/lint/test → release/ に 10 tarball＋manifest.json
```

`release/manifest.json` に版数・sha256・生成コミット・channel（`alpha`）と install コマンドが記録される。

## 2. install（配布セット全 10 tarball を同時に）

`@nanairo-sheet/*` は private・未 publish のため、Facade3（grid・react・server-hono）＋内部7（core・types・collab・render・
selection・ime・server）＝**10 tarball を配布セットとして同時 install** する。React Facade は grid の実行時 closure には必須でないが、
松下を含む React consumer が手作業で別 tarball を補わないよう標準セットへ含める（`react ^19` は consumer が用意する peer dependency）。
`manifest.json` の `install` フィールドをそのまま使う:

```bash
cd <your-consumer>
npm install --no-save --install-links \
  nanairo-sheet-grid-0.1.0-alpha.1.tgz nanairo-sheet-react-0.1.0-alpha.1.tgz \
  nanairo-sheet-server-hono-0.1.0-alpha.1.tgz \
  nanairo-sheet-core-0.1.0-alpha.1.tgz nanairo-sheet-types-0.1.0-alpha.1.tgz \
  nanairo-sheet-collab-0.1.0-alpha.1.tgz nanairo-sheet-render-0.1.0-alpha.1.tgz \
  nanairo-sheet-selection-0.1.0-alpha.1.tgz nanairo-sheet-ime-0.1.0-alpha.1.tgz \
  nanairo-sheet-server-0.1.0-alpha.1.tgz
```

配布物はTS製品ソース（`src/**/*.ts`）と実行時必須assetだけを含み、モノレポ専用の `tsconfig*.json` とテストコードは含めない。
dist配布ではないため、consumer側にTSを透過コンパイルできるビルド環境が必要な点は変わらない。

> consumer は**公開 Facade だけ**を import する（内部 package・`@nanairo-sheet/*/test-support`・source path 直接参照は禁止＝S1-3）。

## 3. serve（同期サーバー）

```ts
import { serve } from '@nanairo-sheet/server-hono';

const server = await serve({
  port: 8790,
  // onDiagnostic は opt-in（既定無出力）。障害切り分け時のみ渡す。
  onDiagnostic: (e) => console.debug('[server]', e.code, e.message),
});
// server.url / server.documentId / server.connectionCount() / await server.stop()
```

## 3b. 独自永続化・認証・サーバー起点操作（consumer 統合・DD-026）

`serve()` は既定でファイル永続化（`persistenceDir`）か in-memory で動く。実案件では **利用側の DB と認証**につなぐ 3 つの口を使う
（Experimental 0.x・型は `@nanairo-sheet/server-hono` の `Serve*`）。以下は擬似コード（`db`/`verifyJwtCookie` は利用側の実装）。

```ts
import { serve } from '@nanairo-sheet/server-hono';
import type { ServeOpLogStore, ServeSnapshotStore } from '@nanairo-sheet/server-hono';

// U1: 永続化ストアの差し替え（例: Postgres）。**append の解決＝durable** が契約（解決後にクライアントへ ACK が出る）。
const oplog: ServeOpLogStore = {
  async append(entries) {
    // 1 トランザクションで「操作ログ INSERT」と「業務表への投影」を行い、commit してから resolve する。
    await db.transaction(async (tx) => {
      for (const e of entries) {
        await tx.insert('sheet_oplog', { document_id: e.documentId, revision: e.revision, envelope: e });
        await project(tx, e); // e.operation（setCells / insertRows / deleteRows）を業務表へ
      }
    });
  },
  async readAll() {
    return { entries: await db.select('sheet_oplog', { orderBy: 'revision' }) }; // revision 昇順・1..N 連番
  },
  async close() {},
};
const snapshotStore: ServeSnapshotStore = {
  // s.snapshot は SDK 内部形式（不透明）。JSON として保存し、そのまま返す。jsonb 可（checksum はキー順非依存）。
  async save(s) { await db.upsert('sheet_snapshots', { document_id: s.documentId, revision: s.revision, data: s }); },
  async loadLatest() { return db.selectLatest('sheet_snapshots'); },
  async close() {},
};

const server = await serve({
  port: 9689,
  documentId: 'production-orders',
  columnOrder: ['order_no', 'item_code', 'item_name', 'unit_price'],
  oplog,
  snapshotStore,
  // snapshot も操作ログも無い初回だけ呼ばれる。DB の現状から document@0 を組む（oplog には載らない・seedRows と併用不可）。
  initialDocument: async () => ({
    rows: (await db.select('raw_production_orders')).map((r) => ({
      rowId: String(r.id),
      cells: { item_code: { kind: 'string', value: r.item_code }, unit_price: { kind: 'number', value: r.unit_price } },
    })),
  }),
  // U2: 認証。Cookie の JWT を検証し身元を返す。null は 401・throw は 500（どちらも接続拒否）。
  authenticate: async ({ headers }) => {
    const user = await verifyJwtCookie(headers.cookie);
    return user === null ? null : { actorId: user.id, displayName: user.name };
  },
});

// U3: サーバー起点の操作（補完・算出列）。通常の受理経路を通り、永続化後に全接続へ配信される。
const result = await server.submit(
  { type: 'setCells', changes: [{ rowId: '42', columnId: 'item_name', value: { kind: 'string', value: '丸棒 φ12' } }] },
  { actorId: 'system' },
);
if (result.status === 'rejected') {
  // result.code（例: 'stale-cell-revision'＝beforeRevision 指定時の OCC 競合）
}
```

- **durable ACK**: `append` が resolve するまでクライアントに ACK は出ない。`append` が reject（投影失敗）した操作は受理されず、
  以降の書込は停止する（fail-stop・接続は切断される）。復旧は再起動（snapshot＋tail）。**SDK は `append` を直列に呼ぶ**（前の呼び出しが
  resolve するまで次を呼ばない）ので、トランザクションは revision 順に commit できる。渡される `entries` は複製（変更しても SDK 内部に影響しない）。
- **初期文書**: `initialDocument` の結果は document@0（revision 0）。ストア指定時は snapshot@0 を保存してから listen する。
  行 ID の重複・`columnOrder` 外の列は起動時エラー。**セル値は number が有限数のみ・date が正準 `YYYY-MM-DD`（実在日）のみ**
  （NaN/Infinity・`2026/9/3` は起動時エラー／`submit` では reject。JSON で null になる値は共同編集の収束を壊すため）。
- **身元**: `authenticate` 指定時、クライアント申告の `actorId`/`displayName` は無視され、受理 envelope の `actorId` と presence の表示名は
  認証結果になる。`clientId` は再接続の同一性のため申告のまま（trusted internal の境界＝別ユーザーの `clientId` 乗っ取りは防がない）。
  Cookie はポートを区別しないため、同期サーバーは API と同一ホスト（本番は同一オリジンのリバースプロキシ配下）に置く。
  hook が throw したときの診断（`auth-error`）には **error message を載せない**（Cookie/トークンの混入防止・種別のみ）。詳細は hook 側で記録する。
  ブラウザーの WebSocket は 401 を判別できない（`close 1006`＝grid は `connect-failed` を通知）ため、認証状態は mount 前に自 API で確認する。
- **無限ループ防止**: `submit` の envelope は `clientId: 'server'`（予約語）・`actorId` は指定値。`append` で投影→再評価する利用側は、
  この `actorId`/`clientId` を見て再評価を抑止する（SDK 側は関知しない）。
- **Undo**: サーバー起点の操作は利用者の Undo 対象にならない（Undo は自クライアントの操作のみ）。
- **排他**: `oplog`/`snapshotStore` は同時指定が必須。`persistenceDir` との併用、`initialDocument` と `seedRows` の併用は起動時エラー。

## 3c. 複数文書を 1 プロセスで serve（DD-043・ADR-0025）

年度別の board のように**列構成が違う複数の文書**を 1 プロセスで持てる（v1 は起動時に決めた N 枚固定）。

```ts
const DOCUMENTS = {
  'plan-2026': { columnOrder: ['2026-04-01', '2026-04-02'], oplog: db.oplog('plan-2026'), snapshotStore: db.snapshots('plan-2026'), initialDocument: () => db.initialRows('plan-2026') },
  'plan-2027': { columnOrder: ['2027-04-01', '2027-04-02'], oplog: db.oplog('plan-2027'), snapshotStore: db.snapshots('plan-2027'), initialDocument: () => db.initialRows('plan-2027') },
};
const server = await serve({
  port: 8790,
  documents: {
    documentIds: Object.keys(DOCUMENTS),      // v1: 起動時に serve する集合（固定）
    resolve: (id) => DOCUMENTS[id] ?? null,   // documentId → 文書構成（null=未知＝拒否）
    // defaultDocumentId: 'plan-2026',        // 省略時は documentIds[0]
  },
});
// server.documentIds … 実際に serve 中の文書／server.quarantined … 起動時の復旧失敗で外した文書
await server.submit(op, { actorId: 'system', documentId: 'plan-2027' }); // 宛先文書を指定
```

クライアント側は `mount({ serverUrl, documentId: 'plan-2027' })` と名乗る（`/config?documentId=`・`/ws?documentId=` が付く）。

- **未知 ID は拒否**: serve していない `documentId` への `/config`・WS 接続は 404（grid は config phase のエラーで止まる）。
  接続先と違う文書を名乗る join / 操作は切断される（単一文書構成の従来接続だけは受理し、サーバー値へ正規化して記録する）。
- **起動時の検疫**: 復旧に失敗した文書だけを外し、残りの文書で立ち上がる（診断 `document-quarantined`・error／`server.quarantined` に載る）。
  1 文書のデータ破損で全文書が起動できなくなる再起動ループを防ぐための挙動で、**単一文書構成（`documents` 未指定）の復旧失敗は
  従来どおり `serve()` が reject する**（0 文書での起動成功を装わない）。
- **排他**: `documents` と単一文書オプション（`documentId`/`columnOrder`/`seedRows`/`persistenceDir`/`oplog`/`snapshotStore`/
  `initialDocument`）は併用できない。文書ごとの排他規則は単一文書と同じ。
- **実行中の追加と撤去（DD-056）**: `await server.addDocument(id, config)` で文書を足し、`await server.removeDocument(id)` で外す
  （プロセスを止めずに版を切り替える）。撤去は接続を切り、受理済みの操作の永続化と `onAccepted` を待ってから保存先を閉じる。
  **保存先は消さない**（同じ保存先で足し直すと続きから復旧する＝新しい版は新しい ID にする）。外した文書への再接続は 404 で、
  未送信の操作は受け付けない。`server.documentIds` は読むたびに最新。
  保存先の close 失敗は reject するが、両ストアの後始末を試し、失敗した文書は保持する。同じ ID の removeDocument または stop で再試行でき、後始末が完了するまで同じ ID の addDocument は reject する。

  ```ts
  // 版を確定して新しい版を作る（前の版は全員が読み取り専用になっている前提）。
  await server.addDocument(`budget-${dept}-v2`, { columnOrder, oplog, snapshotStore, initialDocument: () => fromConfirmed(dept) });
  await server.removeDocument(`budget-${dept}-v1`);
  notifyClients({ open: `budget-${dept}-v2` }); // クライアントは新しい documentId で開き直す
  ```
- **範囲**: 実行時の恒久失敗は従来どおりプロセス単位の fail-stop。将来の無限 Book・複数台への振り分けは `resolve` の差し替えと
  前段の routing で到達する（ADR-0025）。

## 3d. 受理通知で集計を再計算する（`onAccepted`・DD-049）

保存先を持たない構成（in-memory の `serve()`）でも、**受理した操作を 1 件ずつ受け取って**集計の再計算などを起動できる
（通知のためだけに偽の `oplog` を渡す必要はない）。以下は擬似コード（`sumRow` は利用側の実装）。

```ts
import { serve } from '@nanairo-sheet/server-hono';
import type { ServeAcceptedEvent, ServerInstance } from '@nanairo-sheet/server-hono';

let server: ServerInstance | undefined;
server = await serve({
  port: 8790,
  columnOrder: ['item', 'm04', 'm05', 'total'],
  onAccepted: (event) => recalc(event),
});

async function recalc(event: ServeAcceptedEvent): Promise<void> {
  // 自分（server.submit）の書き戻しでは再計算しない＝無限ループの防止は利用側の責務。
  if (event.origin === 'server' || server === undefined) return;
  for (const rowId of new Set(event.changes.map((c) => c.rowId))) {
    // event.changes[i].value / previousValue（前後値）から差分で集計してもよい。
    await server.submit(
      { type: 'setCells', changes: [{ rowId, columnId: 'total', value: { kind: 'number', value: sumRow(rowId) } }] },
      { actorId: 'system' },
    );
  }
}
```

- **呼ばれる時期**: revision を消費した受理 1 件につき 1 回。永続化ありでは `append` 解決（durable）と ACK・配信の**後**に、
  文書ごとに revision 昇順で呼ばれる。reject・noop・再送の重複・seed/`initialDocument`・durable 失敗では呼ばれない。
- **中身**: `documentId`／`revision`／`actorId`（`authenticate` 指定時はサーバー確定値）／`origin`（`'client'`＝接続クライアント・
  `'server'`＝`server.submit`）／`envelope`（oplog と同形・複製）／`changes`（SetCells の前後値。insertRows/deleteRows は空配列）。
- **失敗と待ち合わせ**: hook の戻り値は待たれない（fire-and-forget）。throw・reject は診断 `on-accepted-error`（warn）になり、
  受理・配信・永続化には影響しない。`server.submit` の起点では hook の後に submit の Promise が解決する。

## 3e. 操作ごとに書込を拒否する（`authorizeOperation`・DD-056）

受付締切・版の確定のあとに届いた書込（遅れて届いた入力・表示制御を回り込んだ入力）を、**サーバーで拒否**できる。
拒否してもサーバーは止まらず（fail-stop しない）、送った側の画面だけが元に戻る（grid の `rejected`・`code: 'permission-denied'`）。
状態（どの文書が締め切られたか等）は consumer が持ち、フックは操作ごとに同期で `true`（通す）／`false`（拒否）を返す。

```ts
import { serve } from '@nanairo-sheet/server-hono';

const closedForDepartments = new Set<string>(); // 受付締切中の文書（DB の状態をメモリに写す）
const confirmed = new Set<string>();            // 確定済みの文書

const server = await serve({
  documents,                                     // 3c の複数文書構成
  authenticate,                                  // 3b。actorId をサーバーが確定する（役割で分けるなら必須）
  authorizeOperation: ({ documentId, actorId }) => {
    if (confirmed.has(documentId)) return false;                                   // 確定後は全員拒否
    if (closedForDepartments.has(documentId) && !isStrategy(actorId)) return false; // 締切後は部署担当だけ拒否
    return true;
  },
});
```

- **呼ばれる時点**: WebSocket 接続から届いた文書操作（setCells / insertRows / deleteRows）1 件ごと。sequencer の処理順
  「operationId 冪等 → clientSequence → baseRevision → **認可** → 検証 → 適用」の認可段で呼ばれる。
- **呼ばれない**: 受理済み操作の再送（禁止の前に受理した操作は禁止の後に再送されても受理のまま）・`server.submit`
  （サーバー起点は判定しない）・seed／`initialDocument`。
- **fail-closed**: `true` 以外の戻り値（Promise を含む）と throw は拒否（診断 `authorize-invalid-result`／`authorize-error`）。
  **同期で速く**判定すること（DB を引く状態はメモリに写す）。拒否のたびに診断 `operation-denied`（info）。
- **してはいけないこと**: フックの中から `server.submit`・`server.stop` を呼ぶ（何もせず reject・診断 `authorize-reentry`）。
- **拒否した入力を残す**: 締切後に届いた入力を「未反映」として履歴に残したいときは、`false` を返すときに `request.operation`
  （setCells の値など・複製）を記録キューへ積む（書込は非同期で）。
- **注意**: `authenticate` を指定しないと `actorId` はクライアントの申告値（なりすませる）。判定を変えた時点で永続化待ちだった
  受理済みの操作は有効なまま永続化される（判定の切り替えは、その後に届いた操作から効く）。

## 4. mount（グリッド）と日本語入力

**size 済みの container**（幅・高さを持つ要素）へ mount する。`serverUrl` は必須。

```ts
import { mount, GRID_API_VERSION } from '@nanairo-sheet/grid';
import type { GridEvent } from '@nanairo-sheet/grid';

const container = document.getElementById('app') as HTMLElement; // 幅・高さを CSS で確保しておく

const grid = mount(
  { container },
  {
    serverUrl: 'http://127.0.0.1:8790',
    displayName: 'alice',
    // RowId → 色。値によらず空セルを含む行全体を塗る（view-local・DD-045）。
    rowBackgrounds: { r30: '#e5e7eb' },
    rowBorders: { r30: { top: { color: '#64748b', width: 2 } } },
    columnBorders: { 'col-1': { right: { color: '#94a3b8', width: 2 } } },
    onEvent: (event: GridEvent) => {
      // connection / pending / rejected / divergence / error / remote-change / presence …
      if (event.type === 'error') {
        console.error(`[grid] ${event.code} (${event.phase}): ${event.message}`);
      }
      if (event.type === 'remote-change') {
        // サーバー確定のセル変更（origin: 'remote'＝他者 / 'local'＝自分 / 'server'＝server.submit）。前後値は表示文字列。
        const { revision, origin, actorId, changes } = event.change;
        console.info(`[grid] r${revision} ${origin} ${actorId}`, changes);
      }
    },
    // debug logging hook（opt-in・既定無出力）
    onDiagnostic: (d) => console.debug('[grid]', d.level, d.code, d.message),
  },
);
grid.focus(); // 常駐 textarea へフォーカス → セルをクリック/ダブルクリックし日本語 IME で入力
// 破棄: grid.destroy();（route 遷移・再表示。再 mount で leak しない）
```

- **セル編集**: セルをクリック（アクティブ化）またはダブルクリック（編集開始）し、日本語 IME で変換・確定。
- **共同編集**: 同じ `serverUrl` へ別 client を mount すると変更が相互反映される。
- **接続状態**: `grid.connectionState()`（`online`/`offline`/`stopped`）または `onEvent` の `connection` イベント。
- **確定変更・参加者（DD-049）**: `remote-change` はサーバー確定の SetCells を 1 op＝1 回で届ける（自分の確定もサーバー確定後に
  `origin: 'local'`）。`presence` は参加者一覧（先頭に自分・`self: true`）が変わったときだけ届き、現在値は `grid.presences()`。
  行の挿入・削除、初回接続時（snapshot で読み込んだ状態）は `remote-change` に含まれない。単独グリッドモードではどちらも発火しない。
- **静的な行背景**: `rowBackgrounds` は RowId に追従し、固定 pane と横スクロール先を含む行全体を塗る。行/列背景の
  交差は行が優先し、`columnFormats` の値ベース背景はさらに優先される。描画のみで、文書値・保存・コピー TSV は変わらない。
- **列見出しクリック・セルホバー（DD-052-5）**: `header-click{columnId}` は列記号ヘッダーのクリック通知（並べ替え自体は
  行わない・利用側が実装する）。`cell-hover{rowId,columnId,rect}` はポインタの位置するセルが変わるたびに届く
  （グリッド外・見出し領域・ドラッグ中は全て `null`）。`rect` はセルの viewport 矩形で、ツールチップ等は利用側が
  自前で描画する（SDK は描画しない）。両方とも両モード共通。

## 4b. 単独グリッドモード（サーバー不要・DD-024）

`rowBorders` / `columnBorders`（alpha.4・DD-047）は行の`top/bottom`、列の`left/right`へ
`{ color: CSS色, width: CSS px }`の実線を指定する。有限の`0 < width <= 8`を受理し、DPRに合わせてdevice pxへ丸める。
同じ境界は太い線、同幅なら下側行のtop／右側列のleftを優先。交点は太い線、同幅なら横線を優先する。
背景・値の上、選択・Presenceの下へ描画し、縦罫線で文字overflowを止める。空セル・固定paneを含むデータ領域に適用し、見出しへは延長しない。
不正な色/幅・未知列は`border-config-invalid`でmount失敗。未知行は`row-border-unknown` warn 1回後、同ID到着時に適用する。
行挿入/削除後もIDへ追従し、新規行へ自動コピーしない。表示専用・mount時固定で、文書・保存・コピーTSVの値は変えない。
Reactは同名propと同じ型（`GridBorder` / `GridRowBorders` / `GridColumnBorders`はgridからimport）を使う。

alpha.5（DD-048）から`style?: 'solid' | 'dotted' | 'dashed'`を行・列の罫線へ指定できる。省略はsolid。
`defaultRowBorder`は全データ行の下端（最終行を含む）へ適用し、挿入・削除・standaloneの`setData`後も再mountなしで追従する。
明示top/bottomを上の規則で解決し、明示線がない境界だけ共通線を使う（共通線より細い明示線も優先）。
0行・先頭行上端・見出し・行番号帯・データ外の空白には共通線を描かない。

```tsx
<NanairoSheetView
  mode="standalone"
  columnOrder={columnOrder}
  initialData={data}
  defaultRowBorder={{ color: '#cbd5e1', width: 1, style: 'dotted' }}
  columnBorders={{ quantity: { right: { color: '#94a3b8', width: 1, style: 'dashed' } } }}
/>
```

`quantity`は`columnOrder`に含まれる列IDを使う。gridの`mount`も同名オプション。
線幅w=max(1, round(width×DPR)) device pxに対し、dottedは四角い点w＋隙間2w、dashedは線長4w＋隙間2w。
横線はデータ領域の画面左端、縦線は画面上端をdevice整数へ丸めた位置が周期の原点で、固定paneやscrollで周期を再開しない。
点線・破線の境界は既定格子線を抑止するので、隙間に列・行・値ベース背景が残る。外周の細線は最低1device pxを内側に残す。
任意dash配列・動的setterは提供しない。不正styleも`border-config-invalid`。
Reactはキー順の違い、style省略とsolid明示を同値として扱う。実際の設定変更は再mountになる。
Undo/Redoは既存のセル値編集が対象で、行追加・削除自体のUndo/Redoは未提供。

共同編集サーバーを立てられない場合（バックエンドが Node 以外・単独入力画面）は **単独グリッドモード**で mount する。
`mode: 'standalone'` を渡すと同期サーバー無しで動作し、**確定値の保存は利用側アプリの責務**（認証・保存・DB 書き込みは全面的に利用側）。
SDK は確定通知（`cell-commit` イベント）と再注入（`setData`）の契約だけを提供する。

```ts
import { mount } from '@nanairo-sheet/grid';
import type { GridEvent, GridStandaloneData } from '@nanairo-sheet/grid';

const container = document.getElementById('app') as HTMLElement;

// 初期データ（例: 利用側 API から取得した行）。値は文字列で渡す（数値/日付は自動解釈）。
const initialData: GridStandaloneData = {
  rows: [
    { rowId: 'r1', cells: { 'col-a': '田中', 'col-b': '120000' } },
    { rowId: 'r2', cells: { 'col-a': '鈴木' } },
  ],
};

const grid = mount(
  { container },
  {
    mode: 'standalone',
    columnOrder: ['col-a', 'col-b', 'col-c'], // 単独モードは /config が無いので必須
    initialData,
    onEvent: (event: GridEvent) => {
      if (event.type === 'cell-commit') {
        // 確定値を利用側 API へ保存する（通知のみ＝grid は書き戻さない）。
        for (const c of event.changes) {
          void fetch('/api/cells', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ rowId: c.rowId, columnId: c.columnId, value: c.value }),
          });
          // 保存失敗時は grid.setData(...) で見た目を元へ戻す（利用側の判断）。
        }
      }
    },
  },
);
grid.focus();

// 非同期取得（react-query 等）でデータが届いたら再注入する。
async function reload(): Promise<void> {
  const rows = await fetch('/api/rows').then((r) => r.json());
  grid.setData({ rows });
}
```

- **保存の責務境界**: cell-commit は**通知のみ**。認証・保存・失敗時のロールバック表示は利用側が持つ（`grid.setData` で再注入して復元）。
- **接続状態**: 単独モードの `grid.connectionState()` は `'standalone'` を返す（`connection`/`pending`/`rejected`/`divergence` は発火しない）。
- **fail-fast**: `mode:'standalone'` に `serverUrl`/`displayName`/`clientId` を混在させると `error`（`standalone-options-conflict`）、`columnOrder` 未指定/空は `standalone-options-invalid`。
- **F5 復元**: cell-commit を利用側で保存し、次回 mount の `initialData` として戻せばリロードで値が復元される。

### 長文セル編集（`wrapColumns`・DD-052-1）

`wrapColumns` に含めた列は、長文編集に適した挙動になる（両モード共通）:

- **Alt+Enter でセル内改行**（Excel と同じ）。通常の Enter は従来どおり確定＋下のセルへ移動する。`wrapColumns` に
  含まれない列では Alt+Enter も通常の Enter と同じ確定＋移動のまま変わらない。
- 編集中の常駐 textarea が入力内容に合わせて下へ伸び、一定の高さ（8 行相当。行の高さがそれより高いセルはセルの高さ）を
  超えると内部スクロールに切り替わる。可視域の下端を越える場合は下端までに縮めて内部スクロールにする（DD-055）。
  列幅は変わらない。

```ts
const grid = mount(
  { container },
  {
    mode: 'standalone',
    columnOrder: ['col-a', 'col-b', 'memo'],
    wrapColumns: ['memo'], // memo 列だけ長文編集（Alt+Enter 改行・textarea 自動伸長）
    initialData,
  },
);
```

### 文字列として保つ列（`stringColumns`・DD-052-2）

電話番号・郵便番号・型番など、先頭ゼロや桁数を保ちたい列は `stringColumns` に含める。標準の型変換
（date → number → string の順で判定）をスキップし、空文字以外は常に string として保持する
（編集確定・貼り付け・`setData` の全経路で一貫。既定=未指定の列は従来どおり型変換する）。

```ts
const grid = mount(
  { container },
  {
    mode: 'standalone',
    columnOrder: ['name', 'phone'],
    stringColumns: ['phone'], // 例: '09012345678' が '9012345678'（数値化）にならない
    initialData,
  },
);
```

### 行単位の読み取り専用セル・行操作の無効化（DD-052-3）

`GridStandaloneRow.readOnlyColumns`（**単独グリッドモード専用**）は、その行だけを対象に列を読み取り専用にする
（mount 時の `readOnlyColumns`/`readOnlyRows` は全行/全列に効く別軸のオプション。両方に該当すれば当然読み取り専用）。
`setData` で行データを差し替えるたびに再評価されるため remount は不要。

```ts
const initialData: GridStandaloneData = {
  rows: [
    // この行の col-b だけ読み取り専用（他の行の col-b は編集できる）。
    { rowId: 'r1', cells: { 'col-a': '田中', 'col-b': '承認済' }, readOnlyColumns: ['col-b'] },
    { rowId: 'r2', cells: { 'col-a': '鈴木', 'col-b': '' } },
  ],
};
```

行操作ショートカット（Ctrl+Shift+'+'=挿入／Ctrl+'-'=削除）は `rowOperations: false` で無効化できる（既定 `true`）。
公開 API `insertRows`/`deleteRows` の呼び出しは対象外（consumer の明示的な行操作は妨げない）。両モード共通。

```ts
const grid = mount({ container }, { mode: 'standalone', columnOrder, initialData, rowOperations: false });
```

### 行単位の部分更新（`setRows`・DD-052-4）

`setData` は文書を丸ごと差し替えて Undo/Redo 履歴も消す。一部の行だけを非同期に更新したい場合（他ユーザーの
確定を反映する等）は `setRows` を使う。渡した行だけを置換・追加し、言及しなかった行・既存の Undo 履歴はそのまま残る。

```ts
// 行 r1 の col-a だけ更新（他の行・r1 の他の列・Undo 履歴には触れない）。
grid.setRows([{ rowId: 'r1', cells: { 'col-a': '更新後' } }]);

// 未知の RowId は新規行として末尾へ追加される。
grid.setRows([{ rowId: 'r99', cells: { 'col-a': '新規行' } }]);
```

### 負の数の表示（`columnDisplayFormats` の `negative`・DD-059）

会計帳票の `#,##0_);[Red](#,##0)` のように、負の数を括弧・赤字で表示できる（両モード共通・描画のみ）。
cell-commit・コピー TSV・`setData` で受け渡す値は従来どおり `-1234` のまま変わらない。

```ts
const grid = mount(
  { container },
  {
    mode: 'standalone',
    columnOrder: ['item', 'amount', 'diff'],
    columnDisplayFormats: {
      // -1234 → (1,234) を赤字。正の数と 0 は右に ")" 1文字分あけて、正負の一の位をそろえる。
      amount: { type: 'number', grouping: true, decimals: 0, negative: { style: 'parentheses', color: '#c00' } },
      // -1234 → ▲1,234（style を省くと従来どおり -1,234。color だけの指定もできる）。
      diff: { type: 'number', grouping: true, negative: { style: 'triangle' } },
    },
    initialData,
  },
);
```

`columnFormats` の `textColor` が一致したセルは、そちらの色が負の数の色より優先される。

### セルの状態表示（`cellStatus`・DD-060）

入力値の検証結果をセルの上に出す（単独モード専用）。SDK は値を検証しない。consumer が `cell-commit` を受けて検証し、
`setRows` の `cellStatus` で印を付け外しする。`error` は赤枠＋薄赤の背景、`warning` は橙枠＋薄黄の背景で、空のセルにも付く。

```ts
import type { GridCellStatus } from '@nanairo-sheet/grid';

// 渡した行の状態は丸ごと置き換わる（{} で消える）ため、consumer 側で行ごとの全状態を持って渡す。
const statuses = new Map<string, Record<string, GridCellStatus>>();

grid.subscribe((event) => {
  if (event.type === 'cell-commit') {
    const touched = new Set<string>();
    for (const { rowId, columnId, value } of event.changes) {
      const row = { ...statuses.get(rowId) };
      const message = value.length > 8 ? '8桁を超えています' : null; // 業務の検証
      if (message === null) {
        delete row[columnId];
      } else {
        row[columnId] = { level: 'error', message };
      }
      statuses.set(rowId, row);
      touched.add(rowId);
    }
    grid.setRows([...touched].map((rowId) => ({ rowId, cellStatus: statuses.get(rowId) ?? {} })));
  }
  // メッセージはホバー時の cell-hover に載る。ツールチップは rect の位置に consumer が出す。
  if (event.type === 'cell-hover') {
    showTooltip(event.status?.message ?? null, event.rect);
  }
});
```

- `cellStatus` を省略した `setRows`（`cells` だけの更新）では、その行の状態は残る。`setData`／`initialData` では作り直す
- 状態は文書のデータではない。cell-commit・コピー TSV・Undo/Redo に混ざらず、利用者がセルを編集しても消えない（検証し直して付け外しする）
- 申請・保存の前に、状態の付いたセルが残っていないかを consumer が確かめて止める（確定そのものを止めたいときは下の `validateCell`）
- **両モード共通の `setCellStatus`**（DD-062）: `grid.setCellStatus([{ rowId, cellStatus: { [columnId]: { level: 'error', message } } }])` でも
  同じ決まり（行を丸ごと置き換え・`{}` で消す）で付け外しできる。共同編集モードでも使え、状態は各クライアントの画面だけに持つ
  （サーバーへ送らず、他の参加者には出ない）。単独モードでは `setRows` の `cellStatus` と同じ置き場を使う
- **色を変える**（DD-061）: mount オプション `cellStatusColors: { error: { frame: '#b00020', background: '#fdecee' } }`。
  省略した水準・項目は既定色。React は同名 props

### 確定前の検証（`validateCell`・DD-063）

規則に合わない値を、文書に入る前に止める（両モード共通）。文字列を返すと拒否（その文字列がメッセージ）、`null` なら通す。
拒否された入力は捨てられ（文書・サーバー・Undo は変わらない）、`cell-invalid` イベントで通知される。

```ts
const grid = mount(
  { container },
  {
    mode: 'standalone',
    columnOrder,
    initialData,
    validateCell: ({ columnId, value }) => (columnId === 'amount' && value.replace('-', '').length > 8 ? '8桁を超えています' : null),
  },
);
grid.subscribe((event) => {
  if (event.type === 'cell-invalid') {
    // source: 'edit' | 'select' | 'date' | 'paste'。貼り付けは 1 件でも不正なら全体を拒否し、不正なセルを全部載せる。
    showToast(event.cells.map((c) => c.message).join('\n'));
  }
});
```

- 検証するのは IME/textarea・選択式の候補・日付のカレンダーの確定と貼り付け。空にする確定（Delete・範囲クリア・cut）・Undo/Redo・
  `setRows`/`setData`・リモートの変更は検証しない（必須の確認は申請時に行う）
- `cell-invalid` は確定処理が終わった後に届くので、受け取って `setActiveCell` で元のセルへ戻すこともできる
- `validateCell` が例外を投げたら通す（診断 `validate-cell-threw`）。React では関数を差し替えても開き直さない

### セルごとの背景色（`cellBackgrounds`・DD-069）

入力できるセルと読むだけのセルを色で分けるなど、セル 1 つずつに背景色を付ける。行データの `cellBackgrounds`
（ColumnId → CSS の色）で指定し、両モード共通の `setCellBackgrounds` でも付け外しできる。

```ts
const initialData: GridStandaloneData = {
  rows: [
    // 11月は式で計算する（読むだけ）ので灰、12月は入力できるので白。
    { rowId: 'r1', cells: { m11: '120', m12: '' }, readOnlyColumns: ['m11'], cellBackgrounds: { m11: '#f3f4f6', m12: '#ffffff' } },
  ],
};
// 両モード共通（渡した行の背景を丸ごと置き換える・{} で消す）。
grid.setCellBackgrounds([{ rowId: 'r1', cellBackgrounds: { m12: '#f3f4f6' } }]);
```

- 重なり順は 列の背景（`columnBackgrounds`）→ 行の背景（`rowBackgrounds`）→ **セルの背景** → 値に応じた書式（`columnFormats`）・
  状態表示（`cellStatus`）。未入力の黄・計算できない赤などの状態表示は消えない。結合したセルは左上のセルの色で全体を塗る
- 置き場の決まりは `cellStatus` と同じ: `setRows` では渡した行を丸ごと置き換え、省略した行は保つ（`{}` で消す）。
  `setData`／`initialData` では作り直す。共同編集モードでは各クライアントの画面だけに持つ（サーバーへ送らない）
- 文書のデータではない（cell-commit・コピー・Undo/Redo に混ざらない）。未知の列は静かに飛ばし、空・空白だけ・文字列でない色は
  そのセルだけ捨てて診断 warn（`cell-background-invalid`。mount 時も例外にしない）。CSS の色として正しいかは確かめない
  （描けない色は地の色になる）
- React は ref handle の `setCellBackgrounds`（行データの `cellBackgrounds` は `setData`／`setRows` でそのまま渡る）

### 読むだけのセルへの入力の通知（`edit-blocked`・`cells-skipped`・DD-069）

読むだけのセル（`readOnlyColumns`・`readOnlyRows`・行データの `readOnlyColumns`・結合範囲・表全体の `readOnly`）で編集を
止めたとき、どのセルで何をしたかが届く（両モード共通）。止める動きは従来どおりで、通知が増えるだけ。

```ts
grid.subscribe((event) => {
  if (event.type === 'edit-blocked') {
    // input: 'key'（印字キー・日本語入力オンの打鍵）| 'delete'（Delete・Backspace）| 'f2' | 'dblclick' | 'paste' | 'cut' | 'clear'
    // reason: 'grid-readonly' | 'merged' | 'readonly-row' | 'readonly-column' | 'readonly-cell'
    showToast(explain(event.rowId, event.columnId)); // 「11月は式で計算しています。下の『利用率』を直してください」など
  }
  if (event.type === 'cells-skipped') {
    // operation: 'paste' | 'cut' | 'clear'。範囲の操作で書かずに飛ばしたセル（1 つだけでも）。
    showToast(`${event.cells.length} 件のセルは読むだけのため、書き込みませんでした`);
  }
});
```

- `edit-blocked` は選択中のセル（ダブルクリックはそのセル）について、1 回の操作で 1 回。日本語入力オンの打鍵も 1 打鍵で 1 回
  （読むだけのセルでは変換が始まらない）。印字キーの通知は打鍵の処理が済んだ後（次のキー・クリックの処理より前）に届くので、
  受け取ってすぐ `setActiveCell` で直す先へ動かしても、打った文字が移った先のセルに入ることはない（届く順は操作の順）。結合範囲は左上のセルとして届く。理由が重なるときは `grid-readonly` → `merged` →
  `readonly-row` → `readonly-column` → `readonly-cell` の順で先のもの
- 貼り付け・切り取り・範囲の消去で読むだけのセルを飛ばしたら `cells-skipped`（飛ばしたセルの一覧。結合範囲は覆うセルを全部含む。
  切り取り・範囲の消去では、もともと空のセルは消す値が無いので載らない）。
  書き込みと選択の移動の後に届くので、受け取って `setActiveCell` などを呼んでもよい。`validateCell` で貼り付け全体を拒否したときは出ない
- 表全体が `readOnly` のときは、貼り付け・切り取りも `edit-blocked`（`input: 'paste'`／`'cut'`）で届く（文書は変わらない）
- 届かない: 入力できるセルの編集・移動キー・コピー・修飾キーつきのショートカット・`setRows`／`setData`・リモートの変更・変換中や編集中の操作。
  選択式列の候補欄を開く操作（Alt+↓・検索つきの列の 1 回のクリック）を止めたときも届かない（印字キー・F2・ダブルクリックは届く）

### 選択の変更とダブルクリックの通知（`selection-change`・`cell-dblclick`・`selection()`・DD-070-2）

一覧の行から詳細を開く・選んだ行の詳細を横に出す、に使う（両モード共通）。

```ts
grid.subscribe((event) => {
  if (event.type === 'selection-change') {
    // activeCell: 選択中のセル（行が無ければ null）。range: 枠を描いている範囲（左上・右下の ID。1 セルなら 1 × 1）
    if (event.activeCell !== null) showDetailPane(event.activeCell.rowId);
  }
  if (event.type === 'cell-dblclick') {
    openDetail(event.rowId); // 既定の動き（入力できるセルなら編集の開始）の後に届く
  }
});
const { activeCell, range } = grid.selection(); // 今の選択（ボタンから「選んだ行を開く」など）
```

- `selection-change` は前に知らせた内容と変わったときだけ、描画のループで 1 フレームに 1 回まで届く（ドラッグ中・キーの連打もまとまる）。
  初回のデータの描画の後に最初の選択が 1 回届く。行の挿入・削除で番号だけが変わったときは届かない（ID で比べる）。
  届いた時点で命令 API（`setActiveCell` など）を呼んでよい。直前の操作の結果をすぐ読むときは `selection()` を使う
- `cell-dblclick` は本体のセルだけ（見出し・列の境界・行番号では届かない）。結合範囲は左上のセルとして届く。ダブルクリックで
  編集を始めたくない列は `readOnlyColumns` にする（読むだけのセルでは `edit-blocked` の後に `cell-dblclick` が届く）

### 見出しの印と位置（`setColumnHeaderMarks`・`setColumnGroupMarks`・`header-click`・`column-group-click`・DD-070-6）

並べ替え・絞り込み・列のまとまりの折りたたみは consumer が行い、SDK は見出しに印を描いて、押した場所を知らせる（両モード共通・
view-local・開き直さない）。

```ts
let sort: { columnId: string; dir: 'asc' | 'desc' } | undefined;
grid.subscribe((event) => {
  if (event.type === 'header-click') {
    if (event.target === 'filter') {
      openFilterPopup(event.columnId, event.rect); // 見出しの矩形（stage の座標）の下に候補欄を出す
      return;
    }
    sort = { columnId: event.columnId, dir: sort?.columnId === event.columnId && sort.dir === 'asc' ? 'desc' : 'asc' };
    applySort(sort); // 並べ替えは consumer（DD-070-8 で作り直さずに並びを変えられるようになる）
    // 列ごとに 1 つの印へ合わせてから渡す（同じ列の sort と filter を別のキーにすると後の方で上書きされる）
    const marks: Record<string, GridColumnHeaderMark> = { price: { filter: 'active' }, name: { filter: 'available' } };
    marks[sort.columnId] = { ...marks[sort.columnId], sort: sort.dir };
    grid.setColumnHeaderMarks(marks);
  }
  if (event.type === 'column-group-click') {
    toggleGroup(event.groupId); // 見せる列の切り替えは DD-070-7
    grid.setColumnGroupMarks({ [event.groupId]: { collapsed: isCollapsed(event.groupId) } });
  }
});
```

- 列の印は見出しの右端に、右から絞り込みのボタン（`available`＝枠と ▼・`active`＝塗り）、その左に並べ替えの三角（▲ 昇順・▼ 降順）。
  名前は印を除いた幅の中央に置き、収まらなければ省略記号
- `setColumnHeaderMarks`・`setColumnGroupMarks` は丸ごと置き換える（`{}` で全部消す）。mount オプション `columnHeaderMarks`・
  `columnGroupMarks` は初期値。React は prop の値（参照）が変わったら setter を呼ぶ（開き直さない・memo 化して渡す）
- まとまりの印は `columnGroups` の `id`（省略時は `caption`）で指す。上の段の名前の左に ▾（開いている）／▸（閉じている）
- `header-click` の `rect` は見出しのセルの矩形（2 段の見出しでまとめた列は下の段）、`target` は絞り込みのボタンの上なら
  `'filter'`。2 段の見出しの上の段のクリックは `column-group-click`（列の `header-click` は出ない）
- 不正な項目・未知の列はその項目だけ捨てて診断 warn（`column-header-mark-invalid`。例外にしない）

### 見せる列の切り替え（`hiddenColumns`・`setHiddenColumns`・DD-070-7）

列を作り直さずに隠す・見せる（両モード共通・view-local）。列のまとまりの折りたたみは、まとまりのクリック（`column-group-click`）で
consumer が隠す列を決めて渡す。

```ts
const detail: Record<string, string[]> = { sup: ['sup-name', 'sup-country', 'sup-contact'] }; // まとまり → 折りたためる列
const collapsed = new Set<string>();
grid.subscribe((event) => {
  if (event.type !== 'column-group-click') return;
  if (collapsed.has(event.groupId)) collapsed.delete(event.groupId);
  else collapsed.add(event.groupId);
  grid.setHiddenColumns([...collapsed].flatMap((id) => detail[id] ?? []));
  grid.setColumnGroupMarks(Object.fromEntries(Object.keys(detail).map((id) => [id, { collapsed: collapsed.has(id) }])));
});
```

- 隠した列は幅 0 で残る（列の並びと番号は変わらない）。2 段の見出し・罫線・結合・固定列数などの設定は列の番号のまま効き、まとまりの
  上の段は見えている列だけの幅になる。まとまりの全部の列を隠すと上の段も見えなくなるので、折りたたんでも見せる列（Excel の集計の列）を
  1 つ残す
- 矢印・Tab・クリックは隠した列を飛ばす。選択中のセルの列を隠すと隣の見えている列へ寄る。範囲の選択・コピー・貼り付けは隠した列も含む
- `setHiddenColumns([])` で全部見せる（元の幅に戻る）。保存する列幅（`layout` の `columnWidths`）に 0 は入らない。React は prop の値
  （参照）が変わったら setter を呼ぶ（memo 化して渡す）

### 行番号の列を隠す（`rowHeaders`・DD-073）

左端の行番号の列（1・2・3…、幅 52px）は `rowHeaders: false` で列ごと無くせる（既定 `true`・両モード共通・mount 時固定・view-local）。
最初の列が左端から始まり、空いた幅を本体の列に使える。

```ts
const grid = mount({ container }, { mode: 'standalone', columnOrder, initialData, rowHeaders: false });
```

- 隠した表では、行の高さをドラッグで変えられない（つかむ所が行番号の列にしかないため）。`rowHeights` での指定と、折り返し列の自動の行高は効く
- 列の見出し（上の帯）は残る。固定列・結合・罫線・列幅のドラッグなどの設定と操作は変わらない
- 列幅の合計を表の幅に合わせて計算している consumer は、行番号の列の 52px を引かないようにする

### 見せる行と並び（`setRowView`・`visibleRowIds`・DD-070-8）

表を作り直さずに並べ替える・絞り込む（view-local）。比べ方・条件は consumer が持ち、`getRows` で読んだ値から行 ID の並びを作って渡す。

```ts
// 並べ替え: 全部の行を並べ替えて渡す。
const keys = grid.getRows({ columnIds: ['price'] });
const byPrice = [...keys].sort((a, b) => Number(a.cells.price ?? 0) - Number(b.cells.price ?? 0)).map((r) => r.rowId);
grid.setRowView(byPrice);
grid.setColumnHeaderMarks({ price: { sort: 'asc' } });
// 絞り込み: 残す行だけ渡す（並べ替えと重ねるなら、並べ替えた並びから残す行を選ぶ）。
grid.setRowView(byPrice.filter((id) => keep.has(id)));
// 解除: 文書の並びへ戻す（全部見せる）。
grid.setRowView(null);
// CSV を「見えているとおり」に作る。
const visible = grid.visibleRowIds();
const rows = grid.getRows({ rowIds: visible }); // getRows は文書の並びで返すので visible の順に並べ直す
```

- 一度きりの並び（Excel と同じ）: 値を変えても並び直さない・条件に合わなくなっても隠さない。並び直すときは consumer がもう一度呼ぶ
- 呼んだ後にできた行（行の挿入・`setRows` の新しい行）は、文書の並びで一つ前の見えている行のすぐ後に出る。`setData` で同じ行 ID を
  入れ直したら並びは残る。新しい行 ID で入れ直したら全部見える（文書の並び）
- 範囲の操作（コピー・切り取り・範囲の消去・貼り付け・Ctrl+D）は見えている行だけ。隠した行の値は文書に残る（`getRows` で読める）
- 固定行は見せる並びの先頭の n 行。行をまたぐ結合は並びが変わると張れなくなるので、並べ替え・絞り込みと一緒に使わない
- `scrollToRow`・`setActiveCell` で隠した行を指したら何もしない（診断 info `row-hidden`）
- 共同編集モードでも並びは参加者ごと（他の参加者の画面・文書・Undo は変わらない）。他の参加者が挿した行は一つ前の見えている行のすぐ後に
  出て、消した行は抜ける。隠れている行の値が変わっても画面には出ない（`getRows` では読める）。mount の直後（サーバーの初回の状態を受け取る前）
  に呼んでもよい（受け取った後に効く。それまで `visibleRowIds` は `[]`）

### 表のデータを読む（`getRows`・DD-070-5）

画面に出ている表の今のデータを読む（両モード共通）。共同編集モードでは他の参加者の確定も含む。

```ts
const rows = grid.getRows(); // [{ rowId, cells: { colId: '表示文字列', ... } }, ...]（文書の並び・空のセルは無し）
const keys = grid.getRows({ columnIds: ['price'] }); // 並べ替えのキーの列だけ（大きい表ではこちら）
const csv = toCsv(rows); // CSV は consumer が組み立てる（列見出し・書式は consumer が知っている）
```

- 返す形は `setData` の行と同じで、行 ID とセルの値は `setData({ rows: grid.getRows() })` で元に戻る。数値は桁区切り・指数表記の無い
  十進・日付は `YYYY-MM-DD`。**行データの `readOnlyColumns`・`cellStatus`・`cellBackgrounds` は含まない**（`setData` に戻すときは
  consumer がそれらを足す。足さないと単独モードの `setData` はそれらを消す）
- 共同編集モードでサーバーの初回の状態を受け取る前は `[]`（一部の行だけを返さない）
- 値は自分の未確定の変更を含む今の値。編集中のセルの下書きは含めない。同期で返すので `setData` の直後に読めば新しい行
- 180 列 × 数万行を全部読むと重い（全部のセルの文字列を作る）。必要な列だけを `columnIds` で読む

### 数値の列（`columnTypes` の `type: 'number'`・DD-070-4）

wt%・比率・単価など、数値だけを入れる列に付ける（両モード共通）。

```ts
mount(target, {
  mode: 'standalone',
  columnOrder,
  columnTypes: { wt: { type: 'number' }, price: { type: 'number', invalidMessage: '単価は数値で入力してください' } },
  columnDisplayFormats: { price: { type: 'number', grouping: true } }, // 表示の書式は従来どおり別に指定できる
  onEvent: (event) => {
    if (event.type === 'cell-invalid') showToast(event.cells[0]!.message); // 既定は「数値を入力してください」
  },
});
```

- 通る: `12.5`・`-3`・全角の `１２３`・3 桁区切りの `1,234`（SDK の型変換と同じ判定）。空にする確定も通る
- 拒否: `ND`・`<0.1`・`－`（全角マイナスだけ）・`12.5%`・`2026-01-02` など。入力は捨てられ `cell-invalid` が届く（`validateCell` と同じ）。
  貼り付け・Ctrl+D／Ctrl+R は 1 件でも不正なら全体を書かない
- 数値として通ったセルは、そのあと `validateCell` にも渡る（範囲の検査などは consumer が書く）
- `setData`・`setRows`・リモートの変更の値は検証しない（データを捨てない）。`stringColumns` と同じ列にはできない

### 下方向・右方向へのコピー（Ctrl+D・Ctrl+R・DD-070-3）

設定は要らない（両モード共通）。Excel と同じく、範囲が 2 行以上なら一番上の行を残りの行へ、1 セル（1 行）なら上のセルを写す
（Ctrl+R は列の向き）。コピーして貼り付けたのと同じ扱いで、読むだけのセルは飛ばして `cells-skipped`（`operation: 'fill'`）、
`validateCell` の拒否は全体を拒否（`cell-invalid` の `source: 'fill'`）、Ctrl+Z の 1 回で戻る。確定は `cell-commit`
（単独モード）で 1 回届く。表全体が `readOnly` なら `edit-blocked`（`input: 'fill'`）。

- 選択は動かない。写す先の値が同じセルは書かない（変わるセルが無ければ `cell-commit` も出ない）。空のセルを写すと空になる
- 編集中に押しても何もしない（ブラウザーのブックマーク・再読み込みは起きない）。日本語の変換中は触らない

## 4c. React 組み込み（`<NanairoSheetView>`・DD-025）

React アプリには `@nanairo-sheet/react` の **`<NanairoSheetView>`** コンポーネントで組み込む。Facade は lifecycle と
props/イベント変換だけを担い、**グリッドの内部状態を React state へ複製しない**（憲章 §11.2）。文書データは grid が唯一の
真実源で、非同期取得の反映は **ref（`setData`）** で流す（react-query 等）。

- **peer 依存**: `react ^19`（consumer が用意する。`react-dom` は不要＝Facade は render を行わない）。install 時は
  配布 closure に `@nanairo-sheet/react` を加える（`react` は consumer 自身の依存）。

```tsx
import { useRef, useEffect } from 'react';
import { NanairoSheetView } from '@nanairo-sheet/react';
import type { NanairoSheetViewHandle } from '@nanairo-sheet/react';
import type { GridCellCommitChange, GridStandaloneData } from '@nanairo-sheet/grid';

export function OrderGrid() {
  const ref = useRef<NanairoSheetViewHandle>(null);

  // 非同期取得（例: react-query の結果）を effect から再注入する（React state に文書を持たせない）。
  useEffect(() => {
    void fetch('/api/rows')
      .then((r) => r.json() as Promise<GridStandaloneData>)
      .then((data) => ref.current?.setData(data));
  }, []);

  const handleCommit = (changes: readonly GridCellCommitChange[]) => {
    for (const c of changes) {
      void fetch('/api/cells', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ rowId: c.rowId, columnId: c.columnId, value: c.value }),
      });
      // 保存失敗時は ref.current?.setData(...) で見た目を戻す（利用側の判断）。
    }
  };

  // 親（#nsheet-host）は幅・高さを CSS で確保しておく（style で container を埋める）。
  return (
    <div id="nsheet-host" style={{ position: 'relative', width: '100%', height: '600px' }}>
      <NanairoSheetView
        ref={ref}
        mode="standalone"
        columnOrder={['col-a', 'col-b', 'col-c']}
        rowBackgrounds={{ r30: '#e5e7eb' }}
        rowBorders={{ r30: { top: { color: '#64748b', width: 2 } } }}
        columnBorders={{ 'col-b': { right: { color: '#94a3b8', width: 2 } } }}
        onCellCommit={handleCommit}
        style={{ position: 'absolute', inset: 0 }}
      />
    </div>
  );
}
```

- **props の変更契約（3 分類）**:
  - **識別系**（`mode`/`serverUrl`/`columnOrder`/`wrapColumns`/`documentId`/`displayName`/`clientId`、列スキーマ、
    `frozenRowCount`/`frozenColumnCount`/`columnBackgrounds`/`rowBackgrounds`/`rowBorders`/`columnBorders`/`readOnlyRows`/
    `stringColumns`/`rowOperations`/`rowHeaders`）の変更は**自動 remount**（destroy→mount）。配列（`columnOrder`/`stringColumns` 等）は
    **値**で比較するので、毎 render 新しい配列リテラルを渡しても内容が同じなら remount しない（安定参照が理想だが
    Facade が吸収する）。
  - **初期値系**（`initialData`/`initialColumnWidths`/`initialRowHeights`）は**初回 mount のみ**有効。mount 後の変更は
    無視され診断 warn が出る。**データ再注入は `ref.setData`**、レイアウト保存は `onLayout`→次回 mount の初期値へ。
  - **callback 系**（`onCellCommit`/`onLayout`/`onConnectionChange`/`onRemoteChange`/`onPresenceChange`/`onError`/`onEvent`/
    `onDiagnostic`）は remount せず最新参照へ差し替わる（毎 render 新しい関数を渡してよい）。
- **命令 API（ref）**: `setData(data)`（standalone 再注入）／`setRows(rows)`（standalone 行単位の部分更新・DD-052-4/DD-054。
  言及しなかった行・Undo/Redo 履歴はそのまま）／`focus()`／`connectionState()`／行操作・視点移動
  （`insertRows`/`deleteRows`/`scrollToRow`/`scrollToColumn`/`setActiveCell`）／`presences()`（参加者一覧・未 mount は `[]`・DD-049）／
  `pendingCount()`・`flush()`（送り切り・未 mount は `0`・`flushed`・DD-056）。`GridInstance` 本体は出さない。
- **`readOnly` は識別系ではない**（DD-056）: 値が変わっても開き直さず、同じ grid の `setReadOnly` を呼ぶ（4d）。
- **共同編集モード**: `mode="collaboration"`（省略時の既定）＋`serverUrl` を渡す。standalone props に `serverUrl` を
  書くと**型エラー**（型で排他）。
- **StrictMode**: `<StrictMode>` 配下の二重 mount/cleanup でもリークしない（内部で mount↔destroy が対で走る）。
- **診断 hook の注意**: `onDiagnostic` は**mount 時に渡していれば**後から差し替え可（最新が呼ばれる）。mount 時に未指定で
  後から付ける場合のみ再 mount（識別系変更）が要る（既定無出力＝性能影響ゼロを保つための仕様）。

## 4d. 表示専用の実行時切替と送り切り（`setReadOnly`・`flush`・DD-056）

提出・締切・確定のように**シートの編集可否が変わる**画面では、開き直さずに表示専用へ切り替え、状態を変える前に自分の入力を
送り切ってから処理する（入力を失わない）。

```ts
import { mount } from '@nanairo-sheet/grid';

const grid = mount({ container }, { serverUrl, documentId });

// 自分の操作で状態を変える（提出ボタン）: 編集中のセルを確定し、送り切ってから提出 API を呼ぶ。
async function onSubmitClick(): Promise<void> {
  const result = await grid.flush({ timeoutMs: 10_000 });
  if (result.status !== 'flushed') {
    showMessage(`送信中の入力が ${result.status === 'stopped' ? '送れません' : '残っています'}。接続を確認してください`);
    return;
  }
  await api.submitDepartment();      // 業務側の状態を変える（サーバーで書込を止めるなら authorizeOperation・3e）
  grid.setReadOnly(true);
}

// 他の人の操作で表示専用になった（アプリの通知）: 開き直さずに切り替える。未送信の入力は保持されて送られる。
appEvents.on('sheet-locked', () => grid.setReadOnly(true));
```

- **`setReadOnly(true)`**: 編集中のセルは「確定して移動しない」で確定してから切り替える（変換を確定した直後の状態も確定する）。
  IME 変換中は textarea に触れず、文書を変える他の入口（貼り付け・行操作・Undo/Redo 等）をすぐ止め、変換が終わってから切り替える。
  共同編集セッション・未送信の操作・スクロール位置は保たれる（拒否されれば `rejected` イベント）。`false` で編集可能へ戻す。
- **`flush()`**: 呼んだ時点の編集中のセルを確定し、自分の未確定の操作が 0 になったら `{ status: 'flushed' }`。オフラインなら
  再接続を待ち、上限（既定 10 秒）を過ぎたら `timeout`（`pendingCount`・`editing` 付き）、接続が終端したら `stopped`。reject しない。
- **`pendingCount()`**: 自分の未確定の操作の数（変化は `pending` イベントでも届く）。ページを離れる前の警告などに使える。
- **React**: `readOnly` prop を変えるだけでよい（開き直さない）。送り切りは `ref.current.flush()`。

## 5. エラーコード・診断

- `GridEvent` の `error` / `rejected` は**安定した公開コード**を持つ（`GRID_ERROR_CODES` / `GRID_CONFLICT_CODES`）。
  一覧と意味は **`doc/DD/DD-017/error-codes.md`**。
- `onDiagnostic`（grid・server-hono とも opt-in・既定無出力）で boot/接続/競合/起動停止の診断ログを採取できる。

## 参考

- 実証アプリ: `consumer-app/`（`consumer-app/README.md`）と `bash scripts/consumer-app.sh`。
- 版・破壊的変更: `CHANGELOG.md`。成熟度・対応環境: `doc/adr/0015-stage1-api-maturity-and-tier1-support.md`。
