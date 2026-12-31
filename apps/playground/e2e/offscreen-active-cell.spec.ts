// DD-075 E2E: 選んだマスがスクロールで隠れても、表は送った位置のまま動かず、キー操作は続けて効く。
// 隠れた後の数フレームで戻る不具合なので、送るたびに毎フレームの位置を読む。

import { expect, test, type Page } from '@playwright/test';

import * as sa from './standalone-helpers';

const START = { row: 3, col: 1 };
const base = 'autofocus=0&frozenrows=0&seedrows=200&extracols=30';

interface Position {
  left: number;
  top: number;
}

async function open(page: Page, query: string): Promise<void> {
  await page.goto(`/standalone.html?${base}&${query}`);
  await sa.waitReady(page);
  await sa.selectCell(page, START.row, START.col);
  expect(await sa.activeCell(page)).toEqual(START);
}

async function position(page: Page): Promise<Position> {
  return page.locator('.nsheet-scroller').evaluate((el) => ({ left: el.scrollLeft, top: el.scrollTop }));
}

/** 指定の位置へ送り、続く 6 フレームの位置を集める（送った位置と違うものだけ返す）。 */
async function scrollAndWatch(page: Page, to: Partial<Position>): Promise<Position[]> {
  return page.locator('.nsheet-scroller').evaluate(async (el, target) => {
    if (target.left !== undefined) el.scrollLeft = target.left;
    if (target.top !== undefined) el.scrollTop = target.top;
    const want = { left: target.left ?? el.scrollLeft, top: target.top ?? el.scrollTop };
    const moved: Array<{ left: number; top: number }> = [];
    for (let i = 0; i < 6; i += 1) {
      await new Promise((resolve) => requestAnimationFrame(resolve));
      if (el.scrollLeft !== want.left || el.scrollTop !== want.top) moved.push({ left: el.scrollLeft, top: el.scrollTop });
    }
    return moved;
  }, to);
}

async function settle(page: Page): Promise<void> {
  await page.evaluate(async () => {
    for (let i = 0; i < 6; i += 1) await new Promise((resolve) => requestAnimationFrame(resolve));
  });
}

/** 選んだマスを横にも縦にも隠し、送った位置から動いていないことを確かめる。 */
async function hideActive(page: Page): Promise<Position> {
  const to = { left: 700, top: 900 };
  expect(await scrollAndWatch(page, to)).toEqual([]);
  return to;
}

const editorState = (page: Page) =>
  page.locator('textarea.int-cell-editor').evaluate((el) => ({
    focused: document.activeElement === el,
    display: (el as HTMLElement).style.display,
    clip: (el as HTMLElement).style.clipPath,
    stage: [el.parentElement!.scrollLeft, el.parentElement!.scrollTop],
  }));

/** アクティブセルが見える所にあるか（stage の矩形に全体が入る）。 */
async function activeVisible(page: Page): Promise<boolean> {
  const active = await sa.activeCell(page);
  const rect = await sa.cellRectAt(page, active.row, active.col);
  const area = await page.locator('.nsheet-scroller').evaluate((el) => ({ width: el.clientWidth, height: el.clientHeight }));
  return rect !== null && rect.x >= 0 && rect.y > 0 && rect.x + rect.width <= area.width + 1 && rect.y + rect.height <= area.height + 1;
}

for (const [name, query] of [
  ['固定列なし', 'frozencols=0'],
  ['番号の列なし', 'frozencols=0&rowheaders=0'],
  ['固定列 1', 'frozencols=1'],
] as const) {
  test(`AC1: 少しずつ送って選んだマスが隠れても、表は戻らない（${name}）`, async ({ page }) => {
    await open(page, query);
    for (const axis of ['left', 'top'] as const) {
      for (let to = 20; to <= 320; to += 20) {
        expect(await scrollAndWatch(page, { [axis]: to }), `${axis} ${to}px`).toEqual([]);
      }
      expect(await editorState(page)).toEqual({ focused: true, display: 'block', clip: 'inset(100%)', stage: [0, 0] });
      expect(await scrollAndWatch(page, { [axis]: 0 })).toEqual([]);
      expect((await editorState(page)).clip, '見える所へ送り返すと入力欄も出る').toBe('');
    }
    expect(await sa.activeCell(page)).toEqual(START);
  });
}

test('AC2: 隠れたまま矢印を打つと、選んだマスが動いて見える所へ戻る', async ({ page }) => {
  await open(page, 'frozencols=0');
  await hideActive(page);
  await page.keyboard.press('ArrowRight');
  await settle(page);
  expect(await sa.activeCell(page)).toEqual({ row: START.row, col: START.col + 1 });
  expect(await activeVisible(page)).toBe(true);
});

test('AC2: 隠れたまま文字を打つと、見える所へ戻って最初の 1 文字から入る', async ({ page }) => {
  await open(page, 'frozencols=0&rowheaders=0');
  await hideActive(page);
  await page.keyboard.type('abc');
  await settle(page);
  expect(await activeVisible(page)).toBe(true);
  expect(await editorState(page)).toEqual({ focused: true, display: 'block', clip: '', stage: [0, 0] });
  await page.keyboard.press('Enter');
  const rowId = (await sa.rowIdAt(page, START.row))!;
  const columnId = (await sa.colIdAt(page, START.col))!;
  await expect.poll(() => sa.displayCell(page, rowId, columnId)).toBe('abc');
});

test('AC2: 隠れたままコピーすると選んだマスの値が取れ、表は動かない', async ({ page }) => {
  await open(page, 'frozencols=0');
  await page.keyboard.type('写す値');
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowUp');
  expect(await sa.activeCell(page)).toEqual(START);
  const at = await hideActive(page);
  await page.evaluate(() => {
    document.addEventListener('copy', (event) => {
      (window as unknown as { copied?: string }).copied = event.clipboardData?.getData('text/plain');
    });
  });
  await page.keyboard.press('ControlOrMeta+c');
  await settle(page);
  expect(await page.evaluate(() => (window as unknown as { copied?: string }).copied)).toBe('写す値');
  expect(await position(page)).toEqual(at);
});

test('AC3: 隠れたまま Ctrl を押す・見出しや表の外をクリックしても、表は動かない', async ({ page }) => {
  await open(page, 'frozencols=0');
  const at = await hideActive(page);
  await page.keyboard.press('Control');
  await settle(page);
  expect(await position(page), 'Ctrl').toEqual(at);
  await page.locator('.nsheet-scroller').click({ position: { x: 300, y: 10 } });
  await settle(page);
  expect(await position(page), '見出しのクリック').toEqual(at);
  await page.evaluate(() => {
    const outside = document.createElement('button');
    outside.id = 'outside';
    outside.textContent = '外';
    outside.style.cssText = 'position:fixed;right:0;bottom:0;z-index:100';
    document.body.append(outside);
  });
  await page.locator('textarea.int-cell-editor').evaluate((el) => (el as HTMLElement).focus({ preventScroll: true }));
  expect((await editorState(page)).focused).toBe(true);
  await page.locator('#outside').click();
  await settle(page);
  expect((await editorState(page)).focused).toBe(false);
  expect(await position(page), '表の外のクリック').toEqual(at);
  expect(await sa.activeCell(page)).toEqual(START);
});

test('AC4: Shift＋矢印で 1 画面より大きく選んでも、途中で止まらず起点へ戻らない', async ({ page }) => {
  await open(page, 'frozencols=0');
  const visibleRows = await page.locator('.nsheet-scroller').evaluate((el) => Math.ceil(el.clientHeight / 22));
  const steps = visibleRows + 15;
  for (let i = 0; i < steps; i += 1) await page.keyboard.press('Shift+ArrowDown');
  await settle(page);
  const { top } = await position(page);
  const end = (await sa.cellRectAt(page, START.row + steps, START.col))!;
  const bottom = await page.locator('.nsheet-scroller').evaluate((el) => el.clientHeight);
  expect(top, '起点は隠れている').toBeGreaterThan((START.row + 1) * 22);
  expect(end.y + end.height, '選んだ端が見える').toBeLessThanOrEqual(bottom + 1);
  expect(end.y).toBeGreaterThan(0);
  expect(await sa.activeCell(page)).toEqual(START);
});

test('AC5: 編集中のマスを隠すと、値が確定して表は戻らず、続けて矢印が効く', async ({ page }) => {
  await open(page, 'frozencols=0');
  await page.keyboard.type('途中');
  await hideActive(page);
  const rowId = (await sa.rowIdAt(page, START.row))!;
  const columnId = (await sa.colIdAt(page, START.col))!;
  await expect.poll(() => sa.displayCell(page, rowId, columnId)).toBe('途中');
  expect(await sa.undoDepth(page)).toBe(1);
  expect((await editorState(page)).focused).toBe(true);
  await page.keyboard.press('ArrowDown');
  await settle(page);
  expect(await sa.activeCell(page)).toEqual({ row: START.row + 1, col: START.col });
  expect(await activeVisible(page)).toBe(true);
});

test('AC6: 変換中のマスを隠しても変換は続き、確定できる', async ({ page }) => {
  await open(page, 'frozencols=0');
  await sa.composeOpen(page, 'へんかん');
  await hideActive(page);
  expect(await sa.isComposing(page)).toBe(true);
  const state = await editorState(page);
  expect({ focused: state.focused, display: state.display, clip: state.clip }).toEqual({ focused: true, display: 'block', clip: '' });
  await page.locator('textarea.int-cell-editor').evaluate((el) => {
    const ta = el as HTMLTextAreaElement;
    ta.value = '変換';
    ta.dispatchEvent(new CompositionEvent('compositionend', { data: '変換', bubbles: true }));
    ta.dispatchEvent(new InputEvent('input', { inputType: 'insertCompositionText', data: '変換', isComposing: false, bubbles: true }));
    ta.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', bubbles: true }));
  });
  await page.keyboard.press('Enter');
  const rowId = (await sa.rowIdAt(page, START.row))!;
  const columnId = (await sa.colIdAt(page, START.col))!;
  await expect.poll(() => sa.displayCell(page, rowId, columnId)).toBe('変換');
});

test('AC6: 隠れたまま日本語の変換を始めると、見える所へ戻って入力欄が出る', async ({ page }) => {
  await open(page, 'frozencols=0&rowheaders=0');
  await hideActive(page);
  await sa.composeOpen(page, 'にほんご');
  await settle(page);
  expect(await sa.isComposing(page)).toBe(true);
  expect(await activeVisible(page)).toBe(true);
  expect(await editorState(page)).toEqual({ focused: true, display: 'block', clip: '', stage: [0, 0] });
});
