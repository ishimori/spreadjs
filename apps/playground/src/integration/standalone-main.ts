// 単独グリッドモード（DD-024）の playground consumer。
//
// 共同編集サーバーを一切使わず mount('standalone') する。cell-commit を「利用側 API のモック」＝localStorage へ
// 保存し、次回ロード時に initialData として再注入する（利用側で認証・保存を持つ責務境界の実演＝roadmap §6）。
// E2E は本ページ（standalone.html）を対象に、表示/注入・cell-commit・F5 復元・再mount リークを検証する。
// 内部パッケージ（core/collab/...）は一切 import しない（R1・Facade 経由に一本化）。

import { mount, GRID_API_VERSION } from '@nanairo-sheet/grid';
import { borderOptions } from './border-options';
import { validateCellOption } from './validate-options';
import type {
  GridCellStatusColors,
  GridColumnGroup,
  GridColumnGroupMark,
  GridColumnHeaderMark,
  GridMergedCell,
  GridColumnDisplayFormat,
  GridColumnFormatRule,
  GridColumnType,
  GridDiagnostic,
  GridEvent,
  GridInstance,
  GridNegativeNumberFormat,
  GridStandaloneData,
} from '@nanairo-sheet/grid';
import { getDebugApi } from '@nanairo-sheet/grid/test-support';
import type { GridDebugApi } from '@nanairo-sheet/grid/test-support';

const stage = document.getElementById('int-stage');
const statusEl = document.getElementById('int-status');
if (!(stage instanceof HTMLElement)) {
  throw new Error('#int-stage が見つかりません');
}

// DD-036: 横スクロールが要る検証（固定列・scrollToColumn）のため、`?extracols=N` で列を増やせる
// （既定は従来の 4 列＝未指定なら既存 E2E と完全一致。追加列 ID は col-x0, col-x1, ...）。
const EXTRA_COLUMN_COUNT = (() => {
  const raw = new URLSearchParams(location.search).get('extracols');
  const n = raw === null ? 0 : Number(raw);
  return Number.isInteger(n) && n > 0 && n <= 400 ? n : 0;
})();
const COLUMN_ORDER = [
  'col-a',
  'col-b',
  'col-c',
  'col-d',
  ...Array.from({ length: EXTRA_COLUMN_COUNT }, (_, i) => `col-x${i}`),
];
// DD-036（Codex P2）: 行 0 件の文書（列だけあるシート）を作れるようにする。既定は従来の 20 行。
const SEED_ROW_COUNT = (() => {
  const raw = new URLSearchParams(location.search).get('seedrows');
  const n = raw === null ? 20 : Number(raw);
  return Number.isInteger(n) && n >= 0 && n <= 1000 ? n : 20;
})();

// DD-027-1: 選択式入力列を URL で指定できる（E2E 用・main.ts と同形式）。
// 形式: `?select=col-b:進行中|受注|失注`（複数列は `,`・列末尾 `!free` で allowFreeText:true）。
function parseColumnTypes(raw: string | null): Record<string, GridColumnType> | undefined {
  if (raw === null || raw === '') {
    return undefined;
  }
  const columnTypes: Record<string, GridColumnType> = {};
  for (const spec of raw.split(',')) {
    const colonAt = spec.indexOf(':');
    if (colonAt < 0) {
      continue;
    }
    const columnId = spec.slice(0, colonAt);
    let optionsPart = spec.slice(colonAt + 1);
    // DD-070-3: 列末尾 `!search` で検索つきの候補欄（searchable）。
    const searchable = optionsPart.endsWith('!search');
    if (searchable) {
      optionsPart = optionsPart.slice(0, -'!search'.length);
    }
    const allowFreeText = optionsPart.endsWith('!free');
    if (allowFreeText) {
      optionsPart = optionsPart.slice(0, -'!free'.length);
    }
    const options = optionsPart.split('|').filter((o) => o !== '');
    if (columnId !== '' && options.length > 0) {
      columnTypes[columnId] = {
        type: 'select',
        options,
        ...(allowFreeText ? { allowFreeText: true } : {}),
        ...(searchable ? { searchable: true } : {}),
      };
    }
  }
  return Object.keys(columnTypes).length > 0 ? columnTypes : undefined;
}
// DD-027-2: ハイパーリンク列を URL で指定できる（E2E 用・main.ts と同形式）。
// 形式: `?link=col-b`（複数列は `,`・列末尾 `!open` で defaultOpen:true）。select と併用時は同一 columnTypes へマージ。
function parseLinkColumns(
  raw: string | null,
  base: Record<string, GridColumnType> | undefined,
): Record<string, GridColumnType> | undefined {
  const columnTypes: Record<string, GridColumnType> = { ...(base ?? {}) };
  if (raw !== null && raw !== '') {
    for (const spec of raw.split(',')) {
      let columnId = spec;
      const defaultOpen = columnId.endsWith('!open');
      if (defaultOpen) {
        columnId = columnId.slice(0, -'!open'.length);
      }
      if (columnId !== '') {
        columnTypes[columnId] = defaultOpen ? { type: 'link', defaultOpen: true } : { type: 'link' };
      }
    }
  }
  return Object.keys(columnTypes).length > 0 ? columnTypes : undefined;
}
// DD-070-4: 数値の列を URL で指定できる（E2E 用）。形式: `?number=col-b,col-c`（列末尾 `!msg=…` で invalidMessage）。
function parseNumberColumns(
  raw: string | null,
  base: Record<string, GridColumnType> | undefined,
): Record<string, GridColumnType> | undefined {
  const columnTypes: Record<string, GridColumnType> = { ...(base ?? {}) };
  if (raw !== null && raw !== '') {
    for (const spec of raw.split(',')) {
      const msgAt = spec.indexOf('!msg=');
      const columnId = msgAt < 0 ? spec : spec.slice(0, msgAt);
      if (columnId !== '') {
        columnTypes[columnId] = msgAt < 0 ? { type: 'number' } : { type: 'number', invalidMessage: spec.slice(msgAt + 5) };
      }
    }
  }
  return Object.keys(columnTypes).length > 0 ? columnTypes : undefined;
}
// DD-027-3: セル書式ルールを URL で指定できる（E2E 用・main.ts と同形式）。Fable P3: standalone も配線し駆動可能にする
// （書式描画は mount-controller の buildColumnTypeRegistry→getCellStyle 経路が両モード共通＝経路は既に共有）。
// 形式: `?format=col-b:進行中=badge+bc#34a853+fg#ffffff;受注=bg#fde293`（列は `,`・ルールは `;`・match は `|`）。
function parseColumnFormats(raw: string | null): Record<string, GridColumnFormatRule[]> | undefined {
  if (raw === null || raw === '') {
    return undefined;
  }
  const columnFormats: Record<string, GridColumnFormatRule[]> = {};
  for (const columnSpec of raw.split(',')) {
    const colonAt = columnSpec.indexOf(':');
    if (colonAt < 0) {
      continue;
    }
    const columnId = columnSpec.slice(0, colonAt);
    const rulesPart = columnSpec.slice(colonAt + 1);
    if (columnId === '' || rulesPart === '') {
      continue;
    }
    const rules: GridColumnFormatRule[] = [];
    for (const ruleSpec of rulesPart.split(';')) {
      const eqAt = ruleSpec.indexOf('=');
      if (eqAt < 0) {
        continue;
      }
      const match = ruleSpec.slice(0, eqAt).split('|').filter((m) => m !== '');
      const style: { cellBackground?: string; textColor?: string; badge?: boolean; badgeColor?: string } = {};
      for (const token of ruleSpec.slice(eqAt + 1).split('+')) {
        if (token === 'badge') {
          style.badge = true;
        } else if (token.startsWith('bg')) {
          style.cellBackground = token.slice(2);
        } else if (token.startsWith('fg')) {
          style.textColor = token.slice(2);
        } else if (token.startsWith('bc')) {
          style.badgeColor = token.slice(2);
        }
      }
      if (match.length > 0) {
        rules.push({ match: match.length === 1 ? match[0]! : match, style });
      }
    }
    if (rules.length > 0) {
      columnFormats[columnId] = rules;
    }
  }
  return Object.keys(columnFormats).length > 0 ? columnFormats : undefined;
}
// DD-033-2: 列見出しキャプションを URL で指定できる（E2E 用・main.ts と同形式）。形式: `?caption=col-a:受注日,col-b:金額`。
function parseColumnCaptions(raw: string | null): Record<string, string> | undefined {
  if (raw === null || raw === '') {
    return undefined;
  }
  const captions: Record<string, string> = {};
  for (const spec of raw.split(',')) {
    const colonAt = spec.indexOf(':');
    if (colonAt < 0) {
      continue;
    }
    const columnId = spec.slice(0, colonAt);
    if (columnId !== '') {
      captions[columnId] = spec.slice(colonAt + 1);
    }
  }
  return Object.keys(captions).length > 0 ? captions : undefined;
}
// DD-033-2: 数値/日付の表示書式を URL で指定できる（E2E 用・main.ts と同形式）。
// 形式: `?display=<列>:number;group;dec0;pre¥,<列>:date;YYYY/MM/DD`（spec は `;` 区切りトークン）。
// 負の数（DD-059）: `neg<表記>`（minus/parentheses/triangle）・`negcolor<色>`。
function parseColumnDisplayFormats(raw: string | null): Record<string, GridColumnDisplayFormat> | undefined {
  if (raw === null || raw === '') {
    return undefined;
  }
  const displays: Record<string, GridColumnDisplayFormat> = {};
  for (const spec of raw.split(',')) {
    const colonAt = spec.indexOf(':');
    if (colonAt < 0) {
      continue;
    }
    const columnId = spec.slice(0, colonAt);
    const tokens = spec.slice(colonAt + 1).split(';');
    if (columnId === '') {
      continue;
    }
    if (tokens[0] === 'number') {
      const fmt: {
        type: 'number';
        grouping?: boolean;
        decimals?: number;
        percent?: boolean;
        prefix?: string;
        suffix?: string;
        negative?: GridNegativeNumberFormat;
      } = { type: 'number' };
      const negative: { style?: string; color?: string } = {};
      for (const token of tokens.slice(1)) {
        if (token === 'group') {
          fmt.grouping = true;
        } else if (token === 'pct') {
          fmt.percent = true;
        } else if (token.startsWith('dec')) {
          fmt.decimals = Number(token.slice(3));
        } else if (token.startsWith('pre')) {
          fmt.prefix = token.slice(3);
        } else if (token.startsWith('suf')) {
          fmt.suffix = token.slice(3);
        } else if (token.startsWith('negcolor')) {
          negative.color = token.slice(8);
        } else if (token.startsWith('neg')) {
          negative.style = token.slice(3);
        }
      }
      if (negative.style !== undefined || negative.color !== undefined) {
        fmt.negative = negative as GridNegativeNumberFormat;
      }
      displays[columnId] = fmt;
    } else if (tokens[0] === 'date') {
      displays[columnId] = { type: 'date', pattern: tokens[1] ?? '' };
    }
  }
  return Object.keys(displays).length > 0 ? displays : undefined;
}
const searchParams = new URLSearchParams(location.search);
const columnTypes = parseNumberColumns(
  searchParams.get('number'),
  parseLinkColumns(searchParams.get('link'), parseColumnTypes(searchParams.get('select'))),
);
const columnFormats = parseColumnFormats(searchParams.get('format'));
const columnCaptions = parseColumnCaptions(searchParams.get('caption'));
const columnDisplayFormats = parseColumnDisplayFormats(searchParams.get('display'));
// DD-033-1: 表示専用モードを URL で指定できる（E2E 用・?select= 等と同流儀）。例: `?readonly=1`。
const readOnly = searchParams.get('readonly') === '1';
// DD-035 R4: 読み取り専用列を URL で指定できる（E2E 用）。形式: `?readonlycols=col-b,col-c`。
const readOnlyColumns = (searchParams.get('readonlycols') ?? '').split(',').filter((c) => c !== '');
// RC14（DD-052-3）: 行操作ショートカットの有効・無効を URL で指定できる（E2E 用）。例: `?rowops=0`（既定は有効＝1）。
const rowOperations = searchParams.get('rowops') === '0' ? false : undefined;
// DD-073: 行番号の列を隠す（E2E 用）。例: `?rowheaders=0`（既定は出す）。
const rowHeaders = searchParams.get('rowheaders') === '0' ? false : undefined;
// RC12（DD-052-2）: 文字列として保つ列を URL で指定できる（E2E 用・main.ts と同方式・例 `?stringCol=col-a`）。
const stringColParam = searchParams.get('stringCol');
const stringColumns = stringColParam !== null && stringColParam !== '' ? stringColParam.split(',') : undefined;
// DD-035 R2: 日付列を URL で指定できる（E2E 用）。形式: `?date=col-b,col-c!icon`（列末尾 `!icon` で openOn:'icon'）。
function parseDateColumns(
  raw: string | null,
  base: Record<string, GridColumnType> | undefined,
): Record<string, GridColumnType> | undefined {
  const merged: Record<string, GridColumnType> = { ...(base ?? {}) };
  if (raw !== null && raw !== '') {
    for (const spec of raw.split(',')) {
      let columnId = spec;
      const icon = columnId.endsWith('!icon');
      if (icon) {
        columnId = columnId.slice(0, -'!icon'.length);
      }
      if (columnId !== '') {
        merged[columnId] = icon ? { type: 'date', openOn: 'icon' } : { type: 'date' };
      }
    }
  }
  return Object.keys(merged).length > 0 ? merged : undefined;
}
// DD-036/DD-045: 固定行列数・静的列/行背景・読み取り専用行を URL で指定できる（E2E 用）。
//   ?frozenrows=2&frozencols=5      固定行数・固定列数（未指定は既定 1）
//   ?colbg=col-b:ffe8e8,col-c:eef    列背景（値は CSS color。16進は # 省略可＝URL の # 断片化を避ける）
//   ?rowbg=r5:e5e7eb,r30:fff         行背景（RowId → CSS color）
//   ?readonlyrows=r2,r3              読み取り専用行
function parseFrozenCount(raw: string | null): number | undefined {
  if (raw === null || raw === '') {
    return undefined;
  }
  const n = Number(raw);
  return Number.isInteger(n) && n >= 0 ? n : undefined;
}
/** JSON のクエリ値（未指定・空は undefined。JSON でなければ文字列のまま返して SDK の検証に任せる）。 */
function parseJsonParam(raw: string | null): unknown {
  if (raw === null || raw === '') {
    return undefined;
  }
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return raw;
  }
}
function parseStaticBackgrounds(raw: string | null): Record<string, string> | undefined {
  if (raw === null || raw === '') {
    return undefined;
  }
  const backgrounds: Record<string, string> = {};
  for (const spec of raw.split(',')) {
    const colonAt = spec.indexOf(':');
    if (colonAt < 0) {
      continue;
    }
    const columnId = spec.slice(0, colonAt);
    const color = spec.slice(colonAt + 1);
    if (columnId !== '' && color !== '') {
      backgrounds[columnId] = /^[0-9a-fA-F]{3,8}$/.test(color) ? `#${color}` : color;
    }
  }
  return Object.keys(backgrounds).length > 0 ? backgrounds : undefined;
}
const frozenRowCount = parseFrozenCount(searchParams.get('frozenrows'));
const frozenColumnCount = parseFrozenCount(searchParams.get('frozencols'));
const columnBackgrounds = parseStaticBackgrounds(searchParams.get('colbg'));
const rowBackgrounds = parseStaticBackgrounds(searchParams.get('rowbg'));
// DD-061: 状態表示の色（例 `?statuscolors={"error":{"frame":"#0000ff"}}`）。JSON でなければ文字列のまま渡し、
// SDK の fail-fast（column-types-invalid）を E2E から確かめられるようにする（ハーネス境界）。
const cellStatusColors = parseJsonParam(searchParams.get('statuscolors')) as GridCellStatusColors | undefined;
const readOnlyRows = (searchParams.get('readonlyrows') ?? '').split(',').filter((r) => r !== '');
const columnTypesWithDate = parseDateColumns(searchParams.get('date'), columnTypes);
// DD-064: セルの結合・2段の見出し（JSON・例 `?merged=[{"rowId":"r1","columnId":"col-b","rowSpan":3}]`・
// `?colgroups=[{"caption":"上期","columnIds":["col-c","col-d"]}]`）。JSON でなければ文字列のまま渡し、SDK の fail-fast を
// E2E から確かめられるようにする（statuscolors と同じハーネス境界）。
const mergedCells = parseJsonParam(searchParams.get('merged')) as GridMergedCell[] | undefined;
const columnGroups = parseJsonParam(searchParams.get('colgroups')) as GridColumnGroup[] | undefined;
// DD-070-6: 見出しの印の初期値（例 `?headermarks={"col-b":{"filter":"active"}}`・`?groupmarks={"sup":{"collapsed":true}}`）。
const columnHeaderMarks = parseJsonParam(searchParams.get('headermarks')) as Record<string, GridColumnHeaderMark> | undefined;
const columnGroupMarks = parseJsonParam(searchParams.get('groupmarks')) as Record<string, GridColumnGroupMark> | undefined;
// DD-070-7: 隠す列の初期値（例 `?hidden=col-b,col-c`）。
const hiddenColumns = searchParams.has('hidden') ? (searchParams.get('hidden') ?? '').split(',').filter((c) => c !== '') : undefined;

// 利用側の保存モック（localStorage）。cell-commit を rowId|columnId→value で蓄積し、次回 initialData に混ぜる。
const SAVE_KEY = 'nsheet:standalone:cells';
type SavedCells = Record<string /* rowId */, Record<string /* columnId */, string>>;

function loadSaved(): SavedCells {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    return raw === null ? {} : (JSON.parse(raw) as SavedCells);
  } catch {
    return {};
  }
}
function persist(saved: SavedCells): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(saved));
  } catch {
    // 保存不可（プライベートモード等）でも致命ではない。
  }
}

/** シード行（r0..r19）＋保存済み値をマージした初期データを組む（F5 復元の実演）。 */
function buildInitialData(): GridStandaloneData {
  const saved = loadSaved();
  const rows: GridStandaloneData['rows'] = Array.from({ length: SEED_ROW_COUNT }, (_, i) => {
    const rowId = `r${i}`;
    // 既定シード: col-a に行ラベル。保存済み値があれば上書き。
    const cells: Record<string, string> = { 'col-a': `行${i}` };
    Object.assign(cells, saved[rowId] ?? {});
    return { rowId, cells };
  });
  return { rows };
}

const events: GridEvent[] = [];
// DD-033-1: 診断エントリ（readonly-mode/readonly-blocked/readonly-invalid 等）を記録して E2E から検証する（notice 検証用）。
const diagnostics: GridDiagnostic[] = [];
let connLabel = '未接続';

function renderBar(): void {
  if (statusEl !== null) {
    statusEl.textContent = `SDK ${GRID_API_VERSION} ｜ 単独モード ｜ 接続: ${connLabel} ｜ cell-commit: ${events.filter((e) => e.type === 'cell-commit').length} 件`;
  }
}

// RC13 回帰確認用（DD-052-4・E2E専用）: onCellCommit 内で同期的に setData を呼ぶ consumer を再現する。
// 例: `?rc13sync=1`。既定（未指定）は従来どおり persist するだけ（setData は呼ばない）。
const rc13SyncOnCommit = searchParams.get('rc13sync') === '1';

function onEvent(event: GridEvent): void {
  events.push(event);
  if (event.type === 'cell-commit') {
    // 利用側 API（モック）へ保存する（決定②「通知のみ」＝grid は書き戻さない・利用側が保存）。
    const saved = loadSaved();
    for (const change of event.changes) {
      const row = saved[change.rowId] ?? (saved[change.rowId] = {});
      row[change.columnId] = change.value;
    }
    persist(saved);
    if (rc13SyncOnCommit) {
      // consumer が確定を見て同期的に正規状態を再注入するパターン（楽観更新の確定反映等）を再現する。
      window.__gridInstance?.setData(buildInitialData());
    }
  } else if (event.type === 'error') {
    connLabel = `error[${event.phase}]: ${event.message}`;
  }
  renderBar();
}

/** consumer が公開 API だけで grid を制御するハンドル（route 遷移・E2E 駆動用）。 */
interface StandaloneHandle {
  instance: GridInstance | null;
  readonly events: GridEvent[];
  /** DD-033-1: 診断エントリ列（readOnly 抑止 notice 等の観測用）。 */
  readonly diagnostics: GridDiagnostic[];
  connectionState(): string;
  mount(): void;
  destroy(): void;
  /** 再注入デモ（決定③）: 指定データで setData を呼ぶ。 */
  reinject(data: GridStandaloneData): void;
  /** RC4（DD-052-4）デモ: 行単位の部分更新で setRows を呼ぶ。 */
  applyRows(rows: GridStandaloneData['rows']): void;
  /** localStorage の保存モックを消す（テストの独立性）。 */
  clearSaved(): void;
}

const handle: StandaloneHandle = {
  instance: null,
  events,
  diagnostics,
  connectionState(): string {
    return this.instance?.connectionState() ?? 'none';
  },
  mount(): void {
    if (this.instance !== null) {
      return;
    }
    const instance = mount(
      { container: stage },
      {
        mode: 'standalone',
        // Codex P2 回帰確認用（E2E 専用）: `?badcolumnorder=1` で JS の consumer の配列でない columnOrder を再現する。
        columnOrder: searchParams.get('badcolumnorder') === '1' ? ({} as never) : COLUMN_ORDER,
        initialData: buildInitialData(),
        ...(columnTypesWithDate !== undefined ? { columnTypes: columnTypesWithDate } : {}),
        ...(columnFormats !== undefined ? { columnFormats } : {}),
        ...(columnCaptions !== undefined ? { columnCaptions } : {}),
        ...(columnDisplayFormats !== undefined ? { columnDisplayFormats } : {}),
        ...(readOnly ? { readOnly: true } : {}),
        ...(readOnlyColumns.length > 0 ? { readOnlyColumns } : {}),
        ...(readOnlyRows.length > 0 ? { readOnlyRows } : {}),
        ...(rowOperations !== undefined ? { rowOperations } : {}),
        ...(rowHeaders !== undefined ? { rowHeaders } : {}),
        ...(stringColumns !== undefined ? { stringColumns } : {}),
        ...(frozenRowCount !== undefined ? { frozenRowCount } : {}),
        ...(frozenColumnCount !== undefined ? { frozenColumnCount } : {}),
        ...(columnBackgrounds !== undefined ? { columnBackgrounds } : {}),
        ...(rowBackgrounds !== undefined ? { rowBackgrounds } : {}),
        ...(cellStatusColors !== undefined ? { cellStatusColors } : {}),
        ...(mergedCells !== undefined ? { mergedCells } : {}),
        ...(columnGroups !== undefined ? { columnGroups } : {}),
        ...(columnHeaderMarks !== undefined ? { columnHeaderMarks } : {}),
        ...(columnGroupMarks !== undefined ? { columnGroupMarks } : {}),
        ...(hiddenColumns !== undefined ? { hiddenColumns } : {}),
        ...borderOptions(searchParams),
        ...validateCellOption(searchParams),
        ...(searchParams.has('wrap') ? { wrapColumns: searchParams.get('wrap')!.split(',').filter(Boolean) } : {}),
        onEvent,
        onDiagnostic: (entry) => {
          diagnostics.push(entry);
        },
      },
    );
    this.instance = instance;
    connLabel = instance.connectionState();
    renderBar();
    // DD-066 E2E: SDK の自動 focus なしの初期配置も確認する（既定は従来どおり focus）。
    if (searchParams.get('autofocus') !== '0') instance.focus();
    // E2E introspection（displayCell/ready 等）を公開する（test-support 経由・mount 直後に登録済み）。
    window.__integrationTestApi = getDebugApi(instance);
    window.__gridInstance = instance;
  },
  destroy(): void {
    this.instance?.destroy();
    this.instance = null;
    window.__integrationTestApi = undefined;
    window.__gridInstance = undefined;
    connLabel = '未接続';
    renderBar();
  },
  reinject(data: GridStandaloneData): void {
    this.instance?.setData(data);
  },
  applyRows(rows: GridStandaloneData['rows']): void {
    this.instance?.setRows(rows);
  },
  clearSaved(): void {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {
      // no-op
    }
  },
};

declare global {
  interface Window {
    __standalone?: StandaloneHandle;
    __integrationTestApi?: GridDebugApi;
    __gridInstance?: GridInstance;
  }
}

window.__standalone = handle;
renderBar();
handle.mount();

// DD-052-4（Codex P2）回帰確認用（E2E専用）: boot（microtask）完了前に setRows→setData の順で同期呼び出しする
// consumer を再現する（mount() 呼び出し直後＝同一 tick）。例: `?prebootorder=1`。
// 修正前は起動処理が常に setData を先に適用していたため、実際の呼び出し順が逆転し、最後に呼んだはずの
// setData の値が古い setRows の値で上書きされたまま固定されてしまっていた。
if (searchParams.get('prebootorder') === '1') {
  // ready 判定（rowAxis.count()>1）を満たすため 2 行以上にする（本題は行数ではなく呼び出し順）。
  window.__gridInstance?.setRows([
    { rowId: 'r0', cells: { 'col-a': 'from-setRows' } },
    { rowId: 'r1', cells: { 'col-a': 'setRows-r1' } },
  ]);
  window.__gridInstance?.setData({
    rows: [
      { rowId: 'r0', cells: { 'col-a': 'from-setData' } },
      { rowId: 'r1', cells: { 'col-a': 'setData-r1' } },
    ],
  });
}

// DD-070-8（Codex P2）回帰確認用（E2E 専用）: boot 前に setData→setRowView の順で同期呼び出しする consumer を再現する
// （`?prebootrowview=1`）。setRowView を保留した setData より先に反映すると、注入した行が全部「後からできた行」として見える。
if (searchParams.get('prebootrowview') === '1') {
  window.__gridInstance?.setData({
    rows: Array.from({ length: 5 }, (_v, i) => ({ rowId: `r${i}`, cells: { 'col-a': `行${i}` } })),
  });
  window.__gridInstance?.setRowView(['r3', 'r1']);
}

// DD-062 回帰確認用（E2E 専用）: boot（microtask）完了前に setData→setCellStatus の順で同期呼び出しする consumer を
// 再現する（`?prebootstatus=1`）。setCellStatus を保留せずに置き場へ書くと、後から適用される setData の作り直しで消える。
if (searchParams.get('prebootstatus') === '1') {
  window.__gridInstance?.setData({
    rows: Array.from({ length: 5 }, (_v, i) => ({ rowId: `r${i}`, cells: { 'col-a': `行${i}` } })),
  });
  // Codex P2: JS の consumer の不正な形を混ぜても、queue の再生が止まらず後続が適用される。
  window.__gridInstance?.setCellStatus(null as never);
  window.__gridInstance?.setCellStatus([null, { rowId: 5 }] as never);
  window.__gridInstance?.setCellStatus([{ rowId: 'r1', cellStatus: { 'col-b': { level: 'error', message: 'boot 前' } } }]);
  window.__gridInstance?.setRows([{ rowId: 'r2', cells: { 'col-a': 'boot 前の setRows' } }]);
}
