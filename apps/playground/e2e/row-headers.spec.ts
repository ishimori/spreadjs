// DD-073 E2E: 行番号の列を隠す（rowHeaders: false）。幅 0 として同じ座標計算に通すので、左端の見え方と、
// 左端に接する操作（クリック・入力欄・固定列・結合・列幅）が、行番号の列のある表と同じに働くことを確かめる。

import { expect, test, type Page } from '@playwright/test';

import { openClient, plainTypeAndCommit, displayCell as collabCell, cellRectAt as collabRect, selectCell as collabSelect } from './integration-helpers';
import * as sa from './standalone-helpers';

const HEADER_WIDTH = 52;

type GridWindow = Window & { __gridInstance?: { scrollToColumn(id: string): void } };

async function open(page: Page, query = ''): Promise<void> {
  await page.goto(`/standalone.html?rowheaders=0${query === '' ? '' : `&${query}`}`);
  await expect(page.locator('textarea.int-cell-editor')).toBeAttached({ timeout: 30_000 });
  await sa.waitReady(page);
}

/** 編集中のセル（編集していなければ null）。常駐 textarea は選択中も表示されるので、表示の有無では編集の開始を判定できない。 */
async function editingTarget(page: Page): Promise<unknown> {
  return page.evaluate(() => (window as unknown as { __integrationTestApi: { editingTarget(): unknown } }).__integrationTestApi.editingTarget());
}

const json = (value: unknown): string => encodeURIComponent(JSON.stringify(value));
const scroller = (page: Page) => page.locator('.nsheet-scroller');

/** base canvas の矩形（CSS px）を実画素の RGB で読む。 */
async function pixels(page: Page, x: number, y: number, width: number, height: number): Promise<string[]> {
  return page.evaluate(([px, py, w, h]) => {
    const canvas = document.querySelector('.nsheet-stage canvas') as HTMLCanvasElement;
    const dpr = window.devicePixelRatio;
    const data = canvas.getContext('2d')!.getImageData(Math.round(px * dpr), Math.round(py * dpr), Math.max(1, Math.round(w * dpr)), Math.max(1, Math.round(h * dpr))).data;
    const out: string[] = [];
    for (let i = 0; i < data.length; i += 4) out.push(`${data[i]},${data[i + 1]},${data[i + 2]}`);
    return out;
  }, [x, y, width, height] as const);
}

async function frames(page: Page): Promise<void> {
  await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
}

for (const dpr of [1, 1.25, 2]) {
  test(`AC1: 番号・角・縦の境界線がなく、最初の列が左端から始まる（DPR ${dpr}）`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: dpr });
    try {
      const page = await context.newPage();
      await page.goto('/standalone.html');
      await sa.waitReady(page);
      await frames(page);
      const first = (await sa.cellRectAt(page, 2, 0))!;
      expect(first.x).toBe(HEADER_WIDTH);
      const height = first.y + first.height * 6;
      // 本体は、行番号の列のある表の右側と、隠した表の左側が、マスの左の罫線まで同じ絵になる。
      // 見出しは、境界線（見出しから表の下まで通る線）の 1 device px を除いて同じになる。
      const below = first.y + first.height; // 見出しの下端の太い線（DD-068）を避けた、2 行目から下
      const bodyShown = await pixels(page, HEADER_WIDTH, below, 300, height - below);
      const headShown = await pixels(page, HEADER_WIDTH + 1, 0, 300, 20);

      await open(page);
      await frames(page);
      expect((await sa.cellRectAt(page, 2, 0))!.x).toBe(0);
      expect((await sa.columnHeaderRectAt(page, 0))!.x).toBe(0);
      expect(await pixels(page, 0, below, 300, height - below)).toEqual(bodyShown);
      expect(await pixels(page, 1, 0, 300, 20)).toEqual(headShown);
      // 見出しの左端の 1 device px に境界線が残っていない（文字のない高さで、すぐ右と同じ色）。
      expect((await pixels(page, 0, 3, 1, 1))[0]).toBe((await pixels(page, 2, 3, 1, 1))[0]);
    } finally {
      await context.close();
    }
  });
}

for (const dpr of [1.25, 2]) {
  test(`AC1（Codex P2）: 左端の列に色のついた結合・書式の背景があっても、マスの左の罫線が薄くならない（DPR ${dpr}）`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: dpr });
    try {
      const page = await context.newPage();
      const merged = json([{ rowId: 'r4', columnId: 'col-a', rowSpan: 2 }]);
      const query = `merged=${merged}&rowbg=r4:ffcc00&format=${encodeURIComponent('col-a:行6=bg#00ff00')}`;
      const strip = async (): Promise<string[]> => {
        await frames(page);
        const from = (await sa.cellRectAt(page, 4, 0))!;
        const to = (await sa.cellRectAt(page, 7, 0))!;
        return pixels(page, from.x, from.y, 60, to.y + to.height - from.y);
      };
      await page.goto(`/standalone.html?${query}`);
      await sa.waitReady(page);
      const shown = await strip();
      expect(shown).toContain('255,204,0'); // 結合（行の背景）
      expect(shown).toContain('0,255,0'); // 値による書式
      await open(page, query);
      expect(await strip()).toEqual(shown);
    } finally {
      await context.close();
    }
  });
}

test('AC2: 左端の列をクリック・ドラッグ・ダブルクリックすると、押したセルが選ばれ、入力欄がセルに重なる', async ({ page }) => {
  await open(page);
  const cell = (await sa.cellRectAt(page, 3, 0))!;
  const box = (await scroller(page).boundingBox())!;
  await scroller(page).click({ position: { x: 1, y: cell.y + cell.height / 2 } });
  await expect.poll(() => sa.activeCell(page)).toEqual({ row: 3, col: 0 });

  // ホバーの通知も左端の 1px から届く。
  await page.mouse.move(box.x + 1, box.y + cell.y + cell.height * 1.5);
  await expect
    .poll(async () => (await sa.events(page)).filter((e) => e.type === 'cell-hover').at(-1))
    .toMatchObject({ rowId: 'r4', columnId: 'col-a' });

  const end = (await sa.cellRectAt(page, 5, 1))!;
  await page.mouse.move(box.x + 1, box.y + cell.y + 5);
  await page.mouse.down();
  await page.mouse.move(box.x + end.x + 5, box.y + end.y + 5, { steps: 4 });
  await page.mouse.up();
  await expect
    .poll(async () => (await sa.events(page)).filter((e) => e.type === 'selection-change').at(-1)?.range)
    .toEqual({ startRowId: 'r3', startColumnId: 'col-a', endRowId: 'r5', endColumnId: 'col-b' });

  await scroller(page).dblclick({ position: { x: 2, y: cell.y + cell.height / 2 } });
  await expect.poll(() => editingTarget(page)).toEqual({ rowId: 'r3', columnId: 'col-a' });
  const editor = page.locator('textarea.int-cell-editor');
  await expect.poll(() => editor.evaluate((e) => (e as HTMLElement).style.display)).toBe('block');
  const input = (await editor.boundingBox())!;
  expect(Math.abs(input.x - box.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(input.y - box.y - cell.y)).toBeLessThanOrEqual(1);
  await page.keyboard.press('Escape');
  await sa.composeCommitAtCell(page, 3, 0, '左端');
  await expect.poll(() => sa.displayCell(page, 'r3', 'col-a')).toBe('左端');
});

for (const frozen of [0, 2]) {
  test(`AC3: 固定列 ${frozen} 列で縦横に送っても重ならず、右端の列まで届く`, async ({ page }) => {
    await open(page, `extracols=20&seedrows=80&frozencols=${frozen}&frozenrows=1&autofocus=0`);
    // autofocus=0: 選択中のセルが横に隠れると左端へ戻る動き（行番号の列の有無によらない既存の動き）を避け、座標だけを見る。
    const last = 23; // 4 列 + 追加 20 列
    await scroller(page).evaluate((e) => {
      e.scrollLeft = e.scrollWidth;
      e.scrollTop = 400;
    });
    await frames(page);
    const width = await scroller(page).evaluate((e) => e.clientWidth);
    const right = (await sa.cellRectAt(page, 25, last))!;
    expect(Math.abs(right.x + right.width - width)).toBeLessThanOrEqual(1);

    // 左端のすぐ内側を押す。固定列があれば固定列、なければ送った先の列が選ばれる。
    await scroller(page).click({ position: { x: 2, y: 300 } });
    const picked = (await sa.activeCell(page)).col;
    if (frozen === 0) expect(picked).toBeGreaterThan(3);
    else expect(picked).toBe(0);

    // scrollToColumn は、左へ隠れた列を固定列の右（固定列がなければ左端）から切れずに見せる。
    await page.evaluate(() => (window as GridWindow).__gridInstance!.scrollToColumn('col-c'));
    await expect.poll(async () => (await sa.cellRectAt(page, 25, 2))!.x).toBe(frozen === 0 ? 0 : (await sa.columnHeaderRectAt(page, 1))!.x + (await sa.columnHeaderRectAt(page, 1))!.width);
    if (frozen > 0) expect((await sa.columnHeaderRectAt(page, 0))!.x).toBe(0);
  });
}

test('AC4: 結合・2 段の見出し・指定罫線・列幅のドラッグが左端の列で働く', async ({ page }) => {
  const merged = json([{ rowId: 'r2', columnId: 'col-a', columnSpan: 2 }]);
  const groups = json([{ caption: 'まとまり', columnIds: ['col-a', 'col-b'], id: 'g' }]);
  await open(page, `frozenrows=0&frozencols=0&merged=${merged}&colgroups=${groups}&colborder=col-a:right:3:ff0000`);
  const box = (await scroller(page).boundingBox())!;
  const a = (await sa.columnHeaderRectAt(page, 0))!;
  const b = (await sa.columnHeaderRectAt(page, 1))!;

  // 結合（読むだけ・DD-064）: 右半分を押しても左上のセルになり、選択の枠を兼ねる入力欄が結合の幅で左端から出る。
  const second = (await sa.cellRectAt(page, 2, 1))!;
  await scroller(page).click({ position: { x: b.x + b.width / 2, y: second.y + second.height / 2 } });
  await expect.poll(() => sa.activeCell(page)).toEqual({ row: 2, col: 0 });
  const input = (await page.locator('textarea.int-cell-editor').boundingBox())!;
  expect(Math.abs(input.x - box.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(input.width - a.width - b.width)).toBeLessThanOrEqual(2);
  await page.keyboard.press('Escape');

  // 2 段の見出し: 上の段の左端を押すと、まとまりの矩形が左端から届く。
  await scroller(page).click({ position: { x: 1, y: 6 } });
  const click = (await sa.events(page)).filter((e) => e.type === 'column-group-click').at(-1);
  expect(click?.rect).toMatchObject({ x: 0, width: a.width + b.width });

  // 指定罫線: 列の右の赤い線が、列の境界に出る。
  const row = (await sa.cellRectAt(page, 5, 0))!;
  await frames(page);
  expect((await pixels(page, a.width, row.y + 5, 1, 1))[0]).toBe('255,0,0');

  // 列幅: 下の段の右の境界をつかんで動かす。行番号の列の幅（52px）より細くした後も、境界をつかめる。
  const drag = async (from: number, to: number): Promise<void> => {
    await page.mouse.move(box.x + from, box.y + 36);
    await page.mouse.down();
    await page.mouse.move(box.x + to, box.y + 36, { steps: 4 });
    await page.mouse.up();
    await expect.poll(async () => (await sa.columnHeaderRectAt(page, 0))!.width).toBe(to);
  };
  await drag(a.width, 30);
  await drag(30, 120);
  expect((await sa.columnHeaderRectAt(page, 0))!.x).toBe(0);
});

test('AC5: 左端で行の境界に合わせても行の高さのカーソルが出ず、押すとセルが選ばれる', async ({ page }) => {
  await open(page);
  const cell = (await sa.cellRectAt(page, 4, 0))!;
  const box = (await scroller(page).boundingBox())!;
  const y = cell.y + cell.height - 1;
  await page.mouse.move(box.x + 2, box.y + y);
  await frames(page);
  expect(await scroller(page).evaluate((e) => (e as HTMLElement).style.cursor)).toBe('');
  await page.mouse.down();
  await page.mouse.move(box.x + 2, box.y + y + 60, { steps: 4 });
  await page.mouse.up();
  await expect.poll(() => sa.activeCell(page)).toEqual({ row: 4, col: 0 });
  expect((await sa.cellRectAt(page, 4, 0))!.height).toBe(cell.height);
  expect((await sa.events(page)).filter((e) => e.type === 'layout')).toEqual([]);
});

test('共同編集モード: 隠した人と出している人が同じ文書を直しても、同じセルに入る', async ({ browser }) => {
  const hidden = await openClient(browser, '行番号なし', { rowheaders: '0' });
  const shown = await openClient(browser, '行番号あり');
  try {
    expect((await collabRect(hidden.page, 6, 0))!.x).toBe(0);
    expect((await collabRect(shown.page, 6, 0))!.x).toBe(HEADER_WIDTH);
    const [rowId, columnId] = await hidden.page.evaluate(() => {
      const api = (window as unknown as { __integrationTestApi: { rowIdAt(i: number): string; colIdAt(i: number): string } }).__integrationTestApi;
      return [api.rowIdAt(6), api.colIdAt(0)] as const;
    });
    await collabSelect(hidden.page, 6, 0);
    await plainTypeAndCommit(hidden.page, 'hidden-side');
    await expect.poll(() => collabCell(shown.page, rowId, columnId)).toBe('hidden-side');
    await collabSelect(shown.page, 6, 0);
    await plainTypeAndCommit(shown.page, 'shown-side');
    await expect.poll(() => collabCell(hidden.page, rowId, columnId)).toBe('shown-side');
  } finally {
    await hidden.context.close();
    await shown.context.close();
  }
});
