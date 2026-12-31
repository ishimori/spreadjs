// integration-editor（DD-005 Phase 3・DOM アダプタ）: 統合ページの常駐 textarea（§11.3）を生成し、
// DOM イベント → ime-editing-session（状態機械の結線）→ エフェクト適用の薄いアダプタに徹する。
// IME の正しさと Commit/#8/#4 のロジックは ime-editing-session（DOM 非依存・ユニット検証済み）にあり、
// このファイルは「実 textarea への value/selection/配置/見た目の反映」と「ViewportTransform での配置」だけを担う。
//
// §11.3 常駐 textarea 原則:
//   - グリッドに 1 個だけ生成し destroy まで保持（value/selection/DOM 親は composition 中に触らない・I-3）。
//   - Navigation では透明＋pointer-events:none（クリックは下の scroller へ通す＝入力受け口は保持）。
//   - Editing では白地＋pointer-events:auto。
//   - 可視セルへ ViewportTransform で配置し scroll 中も追従（AC3・§13.5）。画面外は隠す（仮想スクロール）。
//
// #9 競合表示: 競合枠（textarea outline）に加え、textarea より **上の z-index** の badge に他者の確定値を出す
//   （textarea がセル全面を覆ってもサーバー値と A の draft が同時に識別できる）。

import type { CellPosition, GridLayout } from '@nanairo-sheet/ime';
import type { EditorEvent } from '@nanairo-sheet/ime';
import { CELL_TEXT_LINE_HEIGHT } from '@nanairo-sheet/render';
import type { CellRect, ViewportTransform } from '@nanairo-sheet/render';

import {
  computeEditorPlacement,
  computeMergedEditorPlacement,
  computeWrapEditorHeight,
  parkedEditorRect,
  type EditorPlacement,
  type PlacementConfig,
} from './editor-placement';
import {
  createImeEditingSession,
  type DivertedDraft,
  type EditingDocumentPort,
  type EditorChange,
  type ImeEditingSession,
} from './ime-editing-session';
import type { VisibleArea } from './popup-placement';

import type { PresenceUpdate } from '@nanairo-sheet/collab';
import type { SetCellsOperation } from '@nanairo-sheet/core';
import type { OperationId } from '@nanairo-sheet/types';
import type { CellRange } from '@nanairo-sheet/selection';

const CELL_FONT = '13px system-ui, sans-serif';
const EDITING_BACKGROUND = '#ffffff';
const CONFLICT_COLOR = '#d93025';
const EDITOR_Z = '10';
const BADGE_Z = '12'; // textarea より上（#9: 競合表示を隠さない）
// DD-055: wrap 列の編集欄を可視域の下端で縮めるときの下限（1 行分＝行の高さ＋上下の枠 2px×2）。
const WRAP_EDITOR_MIN_HEIGHT = CELL_TEXT_LINE_HEIGHT + 4;

/** DD-075: スクロールで隠れたセルの textarea を、フォーカスを保ったまま見えなくする clip-path。 */
const PARKED_CLIP = 'inset(100%)';

/** keydown 前段裁定へ渡す素の値（DOM 非依存・DD-020-1 案X＋DD-020-3 Undo/Redo 修飾キー）。 */
export interface KeydownInterceptInput {
  readonly key: string;
  readonly shiftKey: boolean;
  /** Ctrl（Windows/Linux の Undo/Redo・DD-020-3）。 */
  readonly ctrlKey: boolean;
  /** Meta=Cmd（macOS の Undo/Redo・DD-020-3）。 */
  readonly metaKey: boolean;
  /** Alt（Undo/Redo 裁定の除外条件・DD-020-3）。 */
  readonly altKey: boolean;
  readonly isComposing: boolean;
}

export interface IntegrationEditorConfig {
  readonly fontForColumn?: (columnId: string) => string;
  /** textarea/badge を配置するコンテナ（position:relative の stage）。 */
  readonly host: HTMLElement;
  readonly document: EditingDocumentPort;
  readonly submit: (operation: SetCellsOperation) => OperationId | void;
  readonly layout: GridLayout;
  readonly onPresenceChange?: (update: PresenceUpdate) => void;
  readonly onChange?: (change: EditorChange) => void;
  /**
   * keydown の前段裁定（DD-020-1 案X・範囲選択）。true=消費（preventDefault し状態機械へ流さない）。
   * mount-controller が Navigation 位相の Shift+矢印（レンジ拡張）等をここで消費する。composition 中は
   * 裁定側（decideNavigationIntercept）が必ず false を返す契約＝IME 経路（CG-1 資産）は変わらない（I-3）。
   */
  readonly interceptKeydown?: (input: KeydownInterceptInput) => boolean;
  /**
   * copy の裁定（DD-020-2）。書き出す TSV を返せば消費（clipboardData.setData＋preventDefault）。null=非消費
   * （ブラウザ既定＝textarea 内テキストの copy）。Navigation 位相のみ TSV を返す契約（mount-controller 側で裁定）。
   */
  readonly onClipboardCopy?: () => string | null;
  /** cut の裁定（DD-020-2）。copy＋範囲クリアを実行し書き出す TSV を返す。null=非消費（textarea 既定）。 */
  readonly onClipboardCut?: () => string | null;
  /** paste の裁定（DD-020-2）。text/plain を受け取り消費したら true（preventDefault）。false=非消費（textarea 既定）。 */
  readonly onClipboardPaste?: (text: string) => boolean;
  /** K4（DD-021-2）: commit 時に対象行が削除済みで draft を退避したときの通知（公開 rejected への写像用）。 */
  readonly onDivert?: (draft: DivertedDraft) => void;
  /**
   * 常駐 textarea が blur したときの通知（DD-027-1・Fable 5 P3-9）。grid コンテナ外クリック等で focus が外れたら
   * mount-controller が選択式ドロップダウンを閉じる。IME 状態機械への blur dispatch は従来どおり（本 hook は追加通知）。
   */
  readonly onBlur?: (relatedTarget: EventTarget | null) => void;
  /**
   * 表示専用モード（DD-033-1）の初期値。true のとき常駐 textarea に `readOnly` 属性を付け（実 IME/実キーボード入力を物理遮断）、
   * composition 系・beforeinput・input・dblclick の DOM イベントを状態機械へ dispatch しない（synthetic も論理遮断）。
   * これにより「実機でも synthetic でも編集 UI が開かない」を成立させる。false/未指定時は完全無変更（分岐追加のみ）。
   * keydown は従来どおり dispatch し、readOnly の編集キー抑止は mount-controller の interceptKeydown（readonly-policy）が担う。
   * DD-056 H12: 実行中の切り替えは `IntegrationEditor.setReadOnly`。
   */
  readonly readOnly?: boolean;
  /**
   * 列単位 readOnly（DD-035 R4）の**論理**ロック判定。true を返す間、composition 系・beforeinput・input・dblclick の DOM
   * イベントを状態機械へ dispatch しない（readOnly=true と同じ分岐を動的条件で共有＝synthetic 経路の論理遮断）。
   * 物理遮断（textarea.readOnly 属性）は `setInputLock` が担う。未指定なら常に false＝現行経路は完全無変更。
   */
  readonly isInputLocked?: () => boolean;
  /**
   * textarea の既定の cut を止めるか（DD-056 H12）。true の間は、cut の裁定（onClipboardCut）が消費しなかったときも既定動作を止める
   * （textarea もクリップボードも変えない）。textarea の readOnly 属性をまだ付けられない間（IME 変換の終わり待ち）に使う。
   * 未指定なら常に false（既存挙動を保つ）。
   */
  readonly isNativeEditBlocked?: () => boolean;
  /**
   * RC1・RC2（DD-052-1）: 折り返し（wrap）列か（ColumnId 文字列で判定）。true の列を編集中は Alt+Enter がセル内
   * 改行になり、textarea が内容に合わせて下へ伸びる（上限＋内部スクロール）。未指定なら常に false（既存挙動を保つ）。
   */
  readonly isWrapColumn?: (columnId: string) => boolean;
  /** RC12（DD-052-2）: 文字列として保つ列か（型変換をスキップ）。未指定なら常に false（既存挙動を保つ）。 */
  readonly isStringColumn?: (columnId: string) => boolean;
  /**
   * DD-055（RC17）: 可視域（ネイティブスクロールバーを除く stage 座標の幅・高さ）。wrap 列の編集欄を可視域の下端で
   * 縮めるのに使う（wrap 列の編集中だけ読む）。未指定なら縮めない。
   */
  readonly visibleArea?: () => VisibleArea;
  /** DD-066: 直前に描いた結合。Navigation 中の枠だけに使い、編集中・変換中の配置は変えない。 */
  readonly mergedRangeAt?: (rowIndex: number, colIndex: number) => CellRange | undefined;
}

export interface IntegrationEditor {
  readonly session: ImeEditingSession;
  /**
   * 列単位 readOnly（DD-035 R4）の**物理**ロック: 常駐 textarea の `readOnly` 属性を同期する（実 IME/実キーボードの入力を
   * ブラウザ側で発生させない）。composition 中は属性を触らない（I-3: 変換中の textarea を変えない）。属性は「表示専用 || 列単位
   * ロック」の和で、表示専用の間は常に readOnly（DD-056: 表示専用中も列ロックの値は記録し、表示専用を解いたときに戻す）。
   * 同値なら DOM を書かない（毎フレーム呼んでも無コスト）。
   */
  setInputLock(locked: boolean): void;
  /**
   * scroller の pointerdown（main が hitTest 済み。null=ヘッダー/範囲外）。`focus: false` は常駐 textarea へフォーカスを
   * 移さない（DD-064: 結合の左上への自動の正規化で、ページの他の入力欄からフォーカスを奪わない）。既定は従来どおり移す。
   */
  pointerdownCell(cell: CellPosition | null, options?: { readonly focus?: boolean }): void;
  /** scroller の dblclick（既存値編集開始）。 */
  doubleClickCell(cell: CellPosition): void;
  /**
   * 表示専用モードを実行中に切り替える（DD-056 H12）。textarea の `readOnly` 属性（＝表示専用 || 列単位ロック）と編集 DOM イベントの
   * 遮断を切り替える。**変換中は呼ばない**こと（呼び出し側が変換の終わりを待つ。防御として変換中は textarea を触らず、属性は次の
   * ロック同期で反映する・I-3）。
   */
  setReadOnly(readOnly: boolean): void;
  /** 編集中のセルを「確定して移動しない」で確定する（DD-056・`ImeEditingSession.commitEdit`）。別タスクから呼ぶこと。 */
  commitEdit(): 'committed' | 'none' | 'composing';
  /** rAF ごとに配置を更新（scroll 追従・RowId 再解決・#4/AC3）。 */
  refreshPlacement(transform: ViewportTransform, placement: PlacementConfig): void;
  focus(): void;
  destroy(): void;
}

export function createIntegrationEditor(config: IntegrationEditorConfig): IntegrationEditor {
  const { host } = config;
  const abort = new AbortController();
  const { signal } = abort;
  // DD-033-1: 表示専用モード。編集を起こす DOM イベントを状態機械へ渡さない（synthetic 論理遮断）。false/未指定は無変更。
  // DD-056 H12: 実行中に setReadOnly で切り替えられる（mount 時の値が初期値）。
  let readOnly = config.readOnly === true;
  // DD-035 R4: 列単位ロック（アクティブセルが readOnlyColumns の列にある間）。readOnly と同じ分岐を動的条件で共有する。
  // isInputLocked 未指定なら常に false＝DD-033-1 以前の経路と完全一致。
  const inputBlocked = (): boolean => readOnly || config.isInputLocked?.() === true;
  let columnLocked = false;
  // DD-056（contract.md §4.5）: 変換確定の直後（EditingAwaitFinalInput）に実際のクリック・blur を受けたら、最終 input の代わりを渡す
  // 判定を macrotask へ予約する（同じタスクで最終 input が届く順序では、その input を先に処理させる）。
  let settleTimer: ReturnType<typeof setTimeout> | undefined;

  // --- 常駐 textarea（1 個・破棄しない） ---
  const textarea = document.createElement('textarea');
  textarea.className = 'int-cell-editor';
  textarea.setAttribute('aria-label', 'セル入力');
  textarea.rows = 1;
  textarea.spellcheck = false;
  textarea.autocapitalize = 'off';
  textarea.style.position = 'absolute';
  textarea.style.display = 'none';
  textarea.style.margin = '0';
  textarea.style.padding = '0 4px';
  textarea.style.border = '2px solid #1a73e8';
  textarea.style.outline = 'none';
  textarea.style.background = 'transparent';
  textarea.style.font = CELL_FONT;
  textarea.style.color = '#202124';
  textarea.style.resize = 'none';
  textarea.style.overflow = 'hidden';
  textarea.style.whiteSpace = 'pre';
  textarea.style.boxSizing = 'border-box';
  textarea.style.zIndex = EDITOR_Z;
  textarea.style.pointerEvents = 'none';
  // DD-033-1: readOnly 属性で実 IME/実キーボードの入力（composition・input）を物理的に発生させない（選択/コピーは可）。
  if (readOnly) {
    textarea.readOnly = true;
  }
  host.appendChild(textarea);

  // --- 競合 badge（textarea より上・#9） ---
  const badge = document.createElement('div');
  badge.className = 'int-conflict-badge';
  badge.style.position = 'absolute';
  badge.style.display = 'none';
  badge.style.zIndex = BADGE_Z;
  badge.style.background = CONFLICT_COLOR;
  badge.style.color = '#fff';
  badge.style.font = '11px system-ui, sans-serif';
  badge.style.padding = '1px 5px';
  badge.style.borderRadius = '3px';
  badge.style.whiteSpace = 'nowrap';
  badge.style.pointerEvents = 'none';
  host.appendChild(badge);

  // port/badge のクロージャは session 生成後に実行されるため、前方参照を ref で保持する。
  const sessionRef: { current: ImeEditingSession | undefined } = { current: undefined };
  let currentRect: CellRect | null = null;
  // CSSOM は inset(0px 0px 0px 0px) を inset(0px) へ正規化するので、要求値で比較して毎フレームの再代入を避ける。
  let currentClipPath = '';
  const setPlacementClip = (value: string): void => {
    if (currentClipPath !== value) {
      textarea.style.clipPath = value;
      currentClipPath = value;
    }
  };
  /** DD-075: 対象のセルはあるがスクロールで隠れているときの textarea の置き場所（見えている・指す先が無いときは null）。 */
  let parked: CellRect | null = null;
  let parkedCommitTimer: ReturnType<typeof setTimeout> | undefined;
  /** 変換中・行消失中は、隠れても textarea を直近位置に留める（理由は port.place）。 */
  const staysInPlace = (): boolean => sessionRef.current?.isComposing() === true || sessionRef.current?.isTargetLost() === true;
  let currentInputFont = CELL_FONT;
  // RC2: 現在 setEditingVisual(true) 中か（Navigation では常に単一行・固定高のまま = 既存挙動を保つ）。
  let editingVisual = false;

  /** RC1・RC2: 現在の編集/アクティブセルが wrap 列か（未指定・列未解決なら false）。 */
  const isEditingWrapColumn = (): boolean => {
    if (config.isWrapColumn === undefined) {
      return false;
    }
    const cell = sessionRef.current?.getActiveCell();
    if (cell === undefined) {
      return false;
    }
    const columnId = config.document.colIdAt(cell.col);
    return columnId !== undefined && config.isWrapColumn(String(columnId));
  };

  /**
   * RC2: セル矩形に対する textarea の高さを決める。wrap 列の編集中でなければ従来どおりセル矩形と同寸の
   * 単一行（変更なし）。wrap 列の編集中は内容（scrollHeight）に合わせて下へ伸ばし、上限を超えたら内部スクロール
   * （上限はセルの高さを下回らず、可視域の下端を越える分は縮める＝DD-055・computeWrapEditorHeight）。
   */
  const applyHeight = (rect: CellRect): void => {
    if (!editingVisual || !isEditingWrapColumn()) {
      textarea.style.whiteSpace = 'pre';
      textarea.style.overflowY = 'hidden';
      textarea.style.height = `${rect.height}px`;
      textarea.style.lineHeight = `${rect.height}px`;
      return;
    }
    textarea.style.whiteSpace = 'pre-wrap';
    textarea.style.wordBreak = 'break-all'; // wrapLines（文字単位・単語境界なし）の折返しに視覚を寄せる
    textarea.style.lineHeight = `${CELL_TEXT_LINE_HEIGHT}px`;
    // 高さを 0 にして中身の高さを測る（前回の伸長分で過大評価しない）。DD-055: セルの高さへ戻して測ると、
    // セルより低く縮めている間は測るたびに内部スクロール位置が切り詰められ、入力中の行が見えなくなる。
    textarea.style.height = '0px';
    const { height, scroll } = computeWrapEditorHeight({
      cellTop: rect.y,
      cellHeight: rect.height,
      contentHeight: textarea.scrollHeight,
      visibleBottom: config.visibleArea?.().height ?? Number.POSITIVE_INFINITY,
      minHeight: WRAP_EDITOR_MIN_HEIGHT,
    });
    textarea.style.height = `${height}px`;
    textarea.style.overflowY = scroll ? 'auto' : 'hidden';
  };

  /**
   * DD-075: スクロールで隠れたセルの textarea は、消さずに見えなくする。display:none にするとフォーカスが外れ、以降の打鍵が
   * どこにも届かない（DD-002 §11.3・DD-020-2 の Codex P1）。編集中なら確定する（見えない所で編集を続けさせない）。
   */
  function park(rect: CellRect): void {
    textarea.style.display = 'block';
    textarea.style.left = `${rect.x}px`;
    textarea.style.top = `${rect.y}px`;
    textarea.style.width = `${rect.width}px`;
    textarea.style.height = `${rect.height}px`;
    setPlacementClip(PARKED_CLIP);
    if (parkedCommitTimer === undefined && sessionRef.current?.getPhase() !== 'Navigation') {
      // commitEdit は IME のイベントと別のタスクから呼ぶ契約。待つ間に打鍵で可視域へ戻ったら確定しない。
      parkedCommitTimer = setTimeout(() => {
        parkedCommitTimer = undefined;
        if (parked !== null) {
          session.commitEdit();
        }
      }, 0);
    }
  }

  // --- TextareaPort（実 DOM への反映。composition 中は value/selection を書かない・I-3） ---
  const port = {
    getValue: () => textarea.value,
    setValue: (value: string) => {
      textarea.value = value;
    },
    setSelectionRange: (start: number, end: number) => {
      textarea.setSelectionRange(start, end);
    },
    focus: () => {
      textarea.focus({ preventScroll: true });
    },
    place: (rect: CellRect | null) => {
      currentRect = rect;
      if (rect === null) {
        // 画面外/削除。composition 中は隠すと IME が壊れるため、直近位置に留める。
        // K4 行消失中（isTargetLost）も隠すと focus 中の textarea が display:none → blur → 非 composing 編集は
        // S-H1 で強制 Commit＝即 divert となり「ドラフトは利用者が確定/破棄するまで消さない」契約（親④/D7）が
        // 破れるため、直近位置に留めて編集を継続させる（Fable P2）。
        if (!staysInPlace()) {
          badge.style.display = 'none';
          if (parked === null) {
            textarea.style.display = 'none'; // 指す先が無い（行・列が無い、幅や高さが 0）→ 打鍵を受けない
          } else {
            park(parked);
          }
        }
        return;
      }
      textarea.style.display = 'block';
      textarea.style.left = `${rect.x}px`;
      const active = sessionRef.current?.getActiveCell();
      const column = active === undefined ? undefined : config.document.colIdAt(active.col);
      const nextFont = column === undefined ? CELL_FONT : config.fontForColumn?.(String(column)) ?? CELL_FONT;
      if (nextFont !== currentInputFont) { textarea.style.font = nextFont; currentInputFont = nextFont; }
      textarea.style.top = `${rect.y}px`;
      textarea.style.width = `${rect.width}px`;
      applyHeight(rect);
    },
    setEditingVisual: (editing: boolean) => {
      editingVisual = editing;
      textarea.style.background = editing ? EDITING_BACKGROUND : 'transparent';
      // Navigation はクリックを下の scroller へ通す（入力受け口は focus で保持）。
      textarea.style.pointerEvents = editing ? 'auto' : 'none';
      // 編集開始時は focus() が効くよう display:block を先に確定する（正しい位置は直後の refreshPlacement が置く）。
      if (editing) {
        textarea.style.display = 'block';
      }
    },
    setConflict: (conflict: boolean) => {
      textarea.style.outline = conflict ? `2px solid ${CONFLICT_COLOR}` : 'none';
      updateBadge(conflict);
    },
    insertNewlineAtCaret: () => {
      // RC1: ブラウザーの既定動作（Enter でのテキスト挿入）に頼らない。Alt 押下中の Enter は
      // Windows のメニューアクセラレータ修飾キーと衝突し、既定の改行挿入が起きない（実機 E2E で確認済み）。
      const start = textarea.selectionStart ?? textarea.value.length;
      const end = textarea.selectionEnd ?? textarea.value.length;
      const value = `${textarea.value.slice(0, start)}\n${textarea.value.slice(end)}`;
      textarea.value = value;
      textarea.setSelectionRange(start + 1, start + 1);
      return value;
    },
  };

  function updateBadge(show: boolean): void {
    const s = sessionRef.current;
    const target = show ? s?.getEditingTarget() : undefined;
    if (target === undefined || target === null || currentRect === null) {
      badge.style.display = 'none';
      return;
    }
    // K4 行消失はセル競合と文言を分ける（Fable P3: 「他者の確定値」は行削除の説明として誤り）。
    if (s?.isTargetLost() === true) {
      badge.textContent = '⚠ この行は削除されました（確定するとドラフトは退避されます）';
    } else {
      const serverValue = config.document.displayText(target.rowId, target.columnId);
      badge.textContent = `⚠ 他者の確定値: ${serverValue === '' ? '(空)' : serverValue}`;
    }
    // セル上端の外側（少し上）へ。textarea を覆わず、かつ画面上端でクランプ。
    badge.style.left = `${currentRect.x}px`;
    badge.style.top = `${Math.max(0, currentRect.y - 16)}px`;
    badge.style.display = 'block';
  }

  const isWrapColumn = config.isWrapColumn;
  const isStringColumn = config.isStringColumn;
  const session = createImeEditingSession({
    document: config.document,
    port,
    submit: config.submit,
    layout: config.layout,
    onPresenceChange: config.onPresenceChange,
    onChange: config.onChange,
    onDivert: config.onDivert,
    isWrapColumn: isWrapColumn === undefined ? undefined : (columnId) => isWrapColumn(String(columnId)),
    isStringColumn: isStringColumn === undefined ? undefined : (columnId) => isStringColumn(String(columnId)),
  });
  sessionRef.current = session;

  // --- DOM イベント → EditorEvent → session.handleEvent（薄いアダプタ） ---
  const on = <K extends keyof HTMLElementEventMap>(
    type: K,
    handler: (event: HTMLElementEventMap[K]) => void,
  ): void => {
    textarea.addEventListener(type, handler, { signal });
  };

  on('compositionstart', () => {
    if (inputBlocked()) {
      return; // DD-033-1/DD-035: synthetic composition も状態機械へ渡さない（編集 UI を開かせない）
    }
    dispatch({ type: 'compositionstart' });
  });
  on('compositionupdate', (event) => {
    if (inputBlocked()) {
      return;
    }
    dispatch({ type: 'compositionupdate', data: event.data });
  });
  on('compositionend', (event) => {
    if (inputBlocked()) {
      return;
    }
    dispatch({ type: 'compositionend', data: event.data });
  });
  on('beforeinput', (event) => {
    if (inputBlocked()) {
      return;
    }
    if (event instanceof InputEvent) {
      dispatch({ type: 'beforeinput', inputType: event.inputType, data: event.data });
    }
  });
  on('input', (event) => {
    if (inputBlocked()) {
      return; // DD-033-1/DD-035: synthetic input（印字）も dispatch しない＝BeginEdit を論理遮断
    }
    if (event instanceof InputEvent) {
      dispatch({
        type: 'input',
        value: textarea.value,
        isComposing: event.isComposing,
        inputType: event.inputType,
        selectionStart: textarea.selectionStart,
        selectionEnd: textarea.selectionEnd,
      });
    }
  });
  on('keydown', (event) => {
    // DD-020-1 前段裁定（案X）: Navigation 位相の Shift+矢印（範囲拡張）等を状態機械の前で消費する。
    // 消費された keydown は状態機械へ届かない（通常 Move にしない）。それ以外は従来どおり全量を流す。
    if (
      config.interceptKeydown?.({
        key: event.key,
        shiftKey: event.shiftKey,
        ctrlKey: event.ctrlKey,
        metaKey: event.metaKey,
        altKey: event.altKey,
        isComposing: event.isComposing,
      }) === true
    ) {
      event.preventDefault();
      return;
    }
    const consumed = session.handleEvent({
      type: 'keydown',
      key: event.key,
      code: event.code,
      isComposing: event.isComposing,
      shiftKey: event.shiftKey,
      altKey: event.altKey,
    });
    // 状態機械が消費したキー（Move/Commit/Cancel/BeginEdit/SuppressKey）は既定動作を止める。
    if (consumed) {
      event.preventDefault();
    }
  });
  on('keyup', (event) => {
    dispatch({ type: 'keyup', key: event.key, isComposing: event.isComposing });
  });
  // DD-020-2 clipboard 配線（常駐 textarea の ClipboardEvent＝IME 資産と共有）。裁定（Navigation 位相か・
  // composition 中でないか）は mount-controller 側の callback が行い、消費時のみ preventDefault する。
  // composition 中は callback が null/false を返す契約＝ブラウザ既定（textarea 内テキスト編集）のまま（I-3）。
  on('copy', (event) => {
    const tsv = config.onClipboardCopy?.();
    if (tsv !== null && tsv !== undefined) {
      event.clipboardData?.setData('text/plain', tsv);
      event.preventDefault(); // 既定の textarea copy を止めてグリッド選択範囲を書き出す
    }
  });
  on('cut', (event) => {
    const tsv = config.onClipboardCut?.();
    if (tsv !== null && tsv !== undefined) {
      event.clipboardData?.setData('text/plain', tsv);
      event.preventDefault();
      return;
    }
    if (config.isNativeEditBlocked?.() === true) {
      event.preventDefault(); // DD-056 H12: readOnly 属性の代わりに既定の cut を止める（textarea・クリップボードとも不変）
    }
  });
  on('paste', (event) => {
    const text = event.clipboardData?.getData('text/plain') ?? '';
    if (config.onClipboardPaste?.(text) === true) {
      event.preventDefault(); // グリッドが消費（textarea へテキストを入れない）
    }
  });
  on('focus', () => {
    dispatch({ type: 'focus' });
  });
  on('blur', (event) => {
    dispatch({ type: 'blur' }); // IME 状態機械への通知（従来どおり・無改変）
    config.onBlur?.(event.relatedTarget); // 検索付き候補への focus 移動は呼び出し側で区別する。
    scheduleSettleIfAwaitingFinalInput(); // DD-056 §4.5: 変換確定の直後の blur は保留になるだけなので、最終 input の代わりを予約する
  });
  // 常駐 textarea 自身のダブルクリック（active セルの既存値編集）。
  on('dblclick', () => {
    if (inputBlocked()) {
      return; // DD-033-1/DD-035: textarea 上の dblclick でも編集を開始しない
    }
    dispatch({ type: 'doubleClick', cell: session.getActiveCell() });
  });

  function dispatch(event: EditorEvent): void {
    session.handleEvent(event);
  }

  /**
   * DD-056（contract.md §4.5・既存不具合の修正）: 変換確定の直後（EditingAwaitFinalInput）に受けたクリック・blur は、状態機械が
   * 「最終 input を待つ」保留にするだけで確定しない。Tier 1（Chromium）では最終 input が来ないため、macrotask で判定し直し、
   * まだ同じ位相なら textarea の値を最終 input の代わりに渡す（保留中のクリックは元のセルへ確定してクリック先へ移る・blur は確定）。
   * 同じタスクで最終 input が届く順序（順序A 等）では、その input が先に処理されて Navigation になるため何もしない。
   */
  function scheduleSettleIfAwaitingFinalInput(): void {
    if (settleTimer !== undefined || session.getPhase() !== 'EditingAwaitFinalInput') {
      return;
    }
    settleTimer = setTimeout(() => {
      settleTimer = undefined;
      session.settleAwaitingFinalInput();
    }, 0);
  }

  /** textarea の readOnly 属性を「表示専用 || 列単位ロック」へ揃える（同値なら DOM を書かない）。変換中は呼ばない（I-3）。 */
  function syncTextareaReadOnly(): void {
    const next = readOnly || columnLocked;
    if (textarea.readOnly !== next) {
      textarea.readOnly = next;
    }
  }

  /** 可視判定の結果を textarea の矩形（隠れていれば null）にし、隠れたときの置き場所を覚える（DD-075）。 */
  function resolvePlacement(p: EditorPlacement, placement: PlacementConfig, clip: string): CellRect | null {
    const hasCell = p.rect.width > 0 && p.rect.height > 0;
    parked = p.visible || !hasCell ? null : parkedEditorRect(p.rect, placement.viewportWidth, placement.viewportHeight);
    if (parked === null || staysInPlace()) {
      setPlacementClip(clip);
    }
    return p.visible ? p.rect : null;
  }

  return {
    session,
    pointerdownCell: (cell, options) => {
      dispatch(cell === null ? { type: 'pointerdown', target: 'outside' } : { type: 'pointerdown', target: 'cell', cell });
      if (cell !== null && !session.isComposing() && options?.focus !== false) {
        // preventScroll: 位置合わせは scroll-follow（mount-controller）が担うので、focus 既定の
        // scrollIntoView がそれと競合して画面が跳ねるのを防ぐ。
        textarea.focus({ preventScroll: true });
      }
      scheduleSettleIfAwaitingFinalInput(); // DD-056 §4.5: 変換確定の直後のセルクリックは保留になるだけなので、最終 input の代わりを予約する
    },
    setReadOnly: (next) => {
      readOnly = next;
      if (!session.isComposing()) {
        syncTextareaReadOnly(); // 変換中は textarea を触らない（I-3）。属性は次のロック同期（setInputLock）で反映される
      }
    },
    commitEdit: () => session.commitEdit(),
    doubleClickCell: (cell) => {
      dispatch({ type: 'doubleClick', cell });
    },
    refreshPlacement: (transform, placement) => {
      session.refreshPlacement((rowIndex, colIndex) => {
        const merge = session.getPhase() === 'Navigation' ? config.mergedRangeAt?.(rowIndex, colIndex) : undefined;
        if (merge !== undefined) {
          const area = config.visibleArea?.();
          const p = computeMergedEditorPlacement(transform, merge, {
            ...placement,
            viewportWidth: Math.min(placement.viewportWidth, area?.width ?? placement.viewportWidth),
            viewportHeight: Math.min(placement.viewportHeight, area?.height ?? placement.viewportHeight),
          });
          const { rect, clip } = p;
          const top = clip.y - rect.y;
          const right = Math.max(0, rect.x + rect.width - clip.x - clip.width);
          const bottom = Math.max(0, rect.y + rect.height - clip.y - clip.height);
          const left = clip.x - rect.x;
          return resolvePlacement(p, placement, `inset(${top}px ${right}px ${bottom}px ${left}px)`);
        }
        return resolvePlacement(computeEditorPlacement(transform, rowIndex, colIndex, placement), placement, '');
      });
      // badge 位置も追従（セル競合 or K4 行消失で表示。targetLost を見ないと rAF ごとに行消失 badge が消える）。
      updateBadge(session.isConflicting() || session.isTargetLost());
    },
    focus: () => {
      textarea.focus({ preventScroll: true });
    },
    setInputLock: (locked) => {
      if (session.isComposing()) {
        return; // composition 中は textarea を触らない（I-3）。変換の後のロック同期で反映する
      }
      // DD-056: 表示専用中も列単位ロックの値は記録する（表示専用を解いたときに列ロックが正しく残るように）。属性は和で揃える。
      columnLocked = locked;
      syncTextareaReadOnly();
    },
    destroy: () => {
      if (settleTimer !== undefined) {
        clearTimeout(settleTimer);
        settleTimer = undefined;
      }
      clearTimeout(parkedCommitTimer);
      abort.abort();
      textarea.remove();
      badge.remove();
    },
  };
}
