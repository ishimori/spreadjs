// DD-072 E2E: 表の文字を DOM と同じ描き方（Windows では ClearType）にする。
//
// Chrome は透過する canvas の文字に ClearType を使わない。base canvas を不透過にし、下から黒が透けないことまで確かめる。
// ClearType が効くかは OS と起動の仕方で変わるため、色づきの絶対値ではなく「同じ文字の DOM と同じか」で判定する。

import { expect, test, type Page } from '@playwright/test';

import * as sa from './standalone-helpers';

/** base canvas の実画素（device px）の矩形を RGBA で読む。 */
async function basePixels(page: Page, x: number, y: number, width: number, height: number): Promise<number[]> {
  return page.evaluate(([px, py, w, h]) => {
    const canvas = document.querySelector('.nsheet-stage canvas');
    if (!(canvas instanceof HTMLCanvasElement)) throw new Error('base canvas missing');
    const ctx = canvas.getContext('2d');
    if (ctx === null) throw new Error('2d context missing');
    return Array.from(ctx.getImageData(px, py, w, h).data);
  }, [x, y, width, height] as const);
}

/** 濃い画素の RGB の最大と最小の差の平均（ClearType なら大きく、灰色の濃淡だけなら 0 に近い）。 */
function colorFringe(data: readonly number[]): number {
  let total = 0;
  let count = 0;
  for (let i = 0; i < data.length; i += 4) {
    const rgb = [data[i] ?? 0, data[i + 1] ?? 0, data[i + 2] ?? 0];
    if ((rgb[0]! + rgb[1]! + rgb[2]!) / 3 < 200) {
      total += Math.max(...rgb) - Math.min(...rgb);
      count += 1;
    }
  }
  if (count === 0) throw new Error('文字の画素が無い');
  return total / count;
}

test('DD-072 表の文字の色づきが、同じ文字の DOM と同じになる（base は不透過・overlay は透過）', async ({ browser }) => {
  const context = await browser.newContext({ deviceScaleFactor: 1.25, viewport: { width: 1280, height: 800 } });
  try {
    const page = await context.newPage();
    await page.goto('/standalone.html');
    await sa.waitReady(page);
    const text = '佐藤 花子';
    await page.evaluate((value) => window.__standalone?.reinject({ rows: [0, 1, 2, 3].map((i) => ({ rowId: `r${i}`, cells: i === 2 ? { 'col-b': value } : {} })) }), text);
    await expect.poll(() => sa.displayCell(page, 'r2', 'col-b')).toBe(text);
    const alpha = await page.locator('.nsheet-stage canvas').evaluateAll((list) => list.map((c) => (c as HTMLCanvasElement).getContext('2d')?.getContextAttributes().alpha));
    expect(alpha).toEqual([false, true]);

    const rect = (await sa.cellRectAt(page, 2, 1))!;
    const cell = await basePixels(page, Math.ceil(rect.x * 1.25) + 2, Math.ceil(rect.y * 1.25) + 2, Math.floor(rect.width * 1.25) - 4, Math.floor(rect.height * 1.25) - 4);
    // 同じ書体・大きさ・色の DOM を置いて撮る。
    await page.evaluate((value) => {
      const label = document.createElement('div');
      label.id = 'dd072-dom';
      label.textContent = value;
      label.style.cssText = 'position:fixed;left:0;top:0;z-index:9999;padding:4px;background:#fff;color:#202124;font:13px system-ui, sans-serif';
      document.body.append(label);
    }, text);
    const shot = await page.locator('#dd072-dom').screenshot();
    const dom = await page.evaluate(async (base64) => {
      const image = new Image();
      image.src = `data:image/png;base64,${base64}`;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.width;
      canvas.height = image.height;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(image, 0, 0);
      return Array.from(ctx.getImageData(0, 0, image.width, image.height).data);
    }, shot.toString('base64'));
    test.info().annotations.push({ type: 'colorFringe', description: `dom=${colorFringe(dom).toFixed(1)} cell=${colorFringe(cell).toFixed(1)}` });
    console.log(`[DD-072] 色づき dom=${colorFringe(dom).toFixed(1)} cell=${colorFringe(cell).toFixed(1)}`);
    expect(Math.abs(colorFringe(cell) - colorFringe(dom))).toBeLessThan(5);
  } finally {
    await context.close();
  }
});

test('DD-072 固定行の境目が実画素の端数にあっても、下から黒が透けない（DPR 1.25）', async ({ browser }) => {
  const context = await browser.newContext({ deviceScaleFactor: 1.25, viewport: { width: 1280, height: 800 } });
  try {
    const page = await context.newPage();
    await page.goto('/standalone.html?frozenrows=1&frozencols=1');
    await sa.waitReady(page);
    await page.evaluate(() => window.__standalone?.reinject({ rows: Array.from({ length: 30 }, (_, i) => ({ rowId: `r${i}`, cells: {} })) }));
    await expect.poll(() => sa.rowCount(page)).toBe(30);
    await expect.poll(() => sa.displayCell(page, 'r1', 'col-b')).toBe('');
    await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
    const boundary = (await sa.cellRectAt(page, 1, 2))!;
    expect(Number.isInteger(boundary.y * 1.25)).toBe(false); // 端数でなければ、この試験は何も確かめていない。
    // 空のセルだけの所を、境目をまたいで縦に読む。罫線（#d4d4d4 = 212）より暗い画素が無いこと。
    const x = Math.round((boundary.x + boundary.width / 2) * 1.25);
    const column = await basePixels(page, x, Math.floor(boundary.y * 1.25) - 6, 1, 13);
    expect(Math.min(...column)).toBeGreaterThanOrEqual(212);
    // 表の端（表示の大きさを実画素へ丸めた余り）にも黒を残さない。
    const size = await page.locator('.nsheet-stage canvas').first().evaluate((c) => [(c as HTMLCanvasElement).width, (c as HTMLCanvasElement).height] as const);
    expect(Math.min(...await basePixels(page, size[0] - 1, Math.round(size[1] / 2), 1, 20))).toBeGreaterThanOrEqual(212);
    expect(Math.min(...await basePixels(page, x + 8, size[1] - 1, 20, 1))).toBeGreaterThanOrEqual(212);
  } finally {
    await context.close();
  }
});

test('DD-072 最初の描画の前（サーバーへ接続できない間）も、大きさを変えた直後も、黒くならない', async ({ page }) => {
  await page.goto('/poc-integration.html?server=http%3A%2F%2F127.0.0.1%3A9');
  const base = page.locator('.nsheet-stage canvas').first();
  await expect(base).toBeAttached();
  const white = Array(4).fill(255);
  await expect.poll(() => base.evaluate((c) => (c as HTMLCanvasElement).width)).toBeGreaterThan(300);
  expect(await basePixels(page, 100, 100, 1, 1)).toEqual(white);
  const before = await base.evaluate((c) => (c as HTMLCanvasElement).width);
  await page.setViewportSize({ width: 1000, height: 700 });
  await expect.poll(() => base.evaluate((c) => (c as HTMLCanvasElement).width)).not.toBe(before);
  expect(await basePixels(page, 100, 100, 1, 1)).toEqual(white);
});
