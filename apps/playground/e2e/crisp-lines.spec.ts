// DD-074 E2E: 色のついたマスの罫線が、表示スケール（DPR）を変えても色のないマスと同じ濃さで、背景が線の隣ににじまない。
// 文字のないマスの全画素を読む。文字は背景と同じ色にして、縁の色を混ぜない。

import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

import * as sa from './standalone-helpers';

const LINE = '212,212,212';
const FILL = '255,204,0';
const STATUS_BACK = '252,232,230';
const STATUS_FRAME = '217,48,37';
const WHITE = '255,255,255';
const COLUMNS = ['col-b', 'col-c', 'col-d'];

const json = (value: unknown): string => encodeURIComponent(JSON.stringify(value));
const valueFill = `format=${encodeURIComponent(COLUMNS.map((c) => `${c}:x=bg#ffcc00+fg#ffcc00`).join(','))}`;
const kinds: ReadonlyArray<{ name: string; query: string; colors: string[]; values?: boolean; status?: boolean; inside?: boolean }> = [
  { name: '値による書式', query: valueFill, colors: [FILL, WHITE], values: true },
  { name: '行の背景', query: 'rowbg=r14:ffcc00,r15:ffcc00,r17:ffcc00', colors: [FILL, WHITE] },
  { name: '列の背景', query: 'colbg=col-c:ffcc00', colors: [FILL, WHITE] },
  { name: '状態表示', query: '', colors: [STATUS_BACK, STATUS_FRAME, WHITE], status: true },
  {
    name: '結合',
    query: `rowbg=r14:ffcc00,r16:ffcc00&merged=${json([
      { rowId: 'r14', columnId: 'col-c', columnSpan: 2 },
      { rowId: 'r16', columnId: 'col-b', columnSpan: 2 },
    ])}`,
    colors: [FILL, WHITE],
  },
];

interface Tally {
  line: Record<string, number>;
  inside: Record<string, number>;
}

/** 14〜17 行 × 3 列の、線の画素（左と上）とマスの中の画素の色を数える。結合の中を通る線は数えない。 */
async function tally(page: Page, merged: boolean): Promise<Tally> {
  const cells: Array<{ rect: sa.CellRect; inner: boolean }> = [];
  for (const row of [14, 15, 16, 17]) {
    for (const col of [1, 2, 3]) {
      const inner = merged && ((row === 14 && col === 3) || (row === 16 && col === 2));
      cells.push({ rect: (await sa.cellRectAt(page, row, col))!, inner });
    }
  }
  return page.evaluate((list) => {
    const canvas = document.querySelectorAll('.nsheet-stage canvas')[0] as HTMLCanvasElement;
    const d = window.devicePixelRatio;
    const image = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
    const edge = (css: number): number => Math.round(css * d + 1e-6);
    const out: { line: Record<string, number>; inside: Record<string, number> } = { line: {}, inside: {} };
    const add = (kind: 'line' | 'inside', x: number, y: number): void => {
      const at = (y * canvas.width + x) * 4;
      const color = image.data.slice(at, at + 3).join();
      out[kind][color] = (out[kind][color] ?? 0) + 1;
    };
    for (const { rect, inner } of list) {
      const [left, top, right, bottom] = [edge(rect.x), edge(rect.y), edge(rect.x + rect.width), edge(rect.y + rect.height)];
      for (let y = top + 1; y < bottom; y += 1) add(inner ? 'inside' : 'line', left, y);
      for (let x = left + 1; x < right; x += 1) add('line', x, top);
      for (let y = top + 1; y < bottom; y += 1) for (let x = left + 1; x < right; x += 1) add('inside', x, y);
    }
    return out;
  }, cells);
}

for (const dpr of [1, 1.25, 1.5, 1.75, 2]) {
  test(`AC1・AC2: 線に背景が重ならず、マスの中は塗る色だけになる（DPR ${dpr}）`, async ({ browser }) => {
    const context = await browser.newContext({ deviceScaleFactor: dpr, viewport: { width: 900, height: 500 } });
    try {
      for (const kind of kinds) {
        const page = await context.newPage();
        await page.goto(`/standalone.html?rowheaders=0&autofocus=0&frozenrows=0&frozencols=0&seedrows=60&extracols=20&${kind.query}`); // 選んだマスを見せるための自動の送りを止める
        await sa.waitReady(page);
        await page.evaluate(
          ({ columns, values, status }) => {
            const grid = (window as unknown as { __gridInstance: { setRows(rows: unknown[]): void } }).__gridInstance;
            grid.setRows(
              Array.from({ length: 6 }, (_v, i) => ({
                rowId: `r${13 + i}`,
                cells: Object.fromEntries(['col-a', ...columns].map((c, k) => [c, values && k > 0 && (i + k) % 4 !== 0 ? 'x' : ''])),
                ...(status && i % 2 === 1 ? { cellStatus: { 'col-c': { level: 'error' }, 'col-d': { level: 'error' } } } : {}),
              })),
            );
          },
          { columns: COLUMNS, values: kind.values === true, status: kind.status === true },
        );
        // 止めたままと、境目の端数が変わる位置まで送ったとき（小数の位置は単体の device-snap が見る。DPR を模したブラウザーは整数で止まる）。
        const start = (await sa.cellRectAt(page, 14, 1))!;
        for (const scroll of [0, 34]) {
          await page.locator('.nsheet-scroller').evaluate((el, to) => el.scrollTo(to / 4, to), scroll);
          await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
          const now = (await sa.cellRectAt(page, 14, 1))!;
          expect([Math.abs(start.y - now.y - scroll) < 1, Math.abs(start.x - now.x - scroll / 4) < 1], '指定した位置まで送られている').toEqual([true, true]);
          const found = await tally(page, kind.name === '結合');
          // ブラウザーは 1px の線の端や交点の数画素を薄く描くことがある（色のないマスも同じ・約 0.2%）。直す前は半分前後が崩れていた。
          const total = Object.values(found.line).reduce((sum, n) => sum + n, 0);
          expect.soft((found.line[LINE] ?? 0) / total, `${kind.name}・${scroll}px 送る: 線 ${JSON.stringify(found.line)}`).toBeGreaterThan(0.99);
          expect.soft(Object.keys(found.inside).sort(), `${kind.name}・${scroll}px 送る: マスの中`).toEqual([...kind.colors].sort());
        }
        await page.close();
      }
    } finally {
      await context.close();
    }
  });
}
