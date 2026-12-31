// DD-073 unit: 行番号の列を隠した表（headerWidth=0）の座標・当たり判定・描画。

import { describe, expect, it } from 'vitest';

import { createColumnId, createRowId } from '@nanairo-sheet/types';

import { createAxis } from './axis';
import { createBaseLayer } from './base-layer';
import { createChunkStore } from './chunk-store';
import { createViewportTransform, type ViewportTransform } from './viewport';

const HEADER_H = 24;
const COL_W = 80;
const ROW_H = 22;

function transformOf(headerWidth: number, frozenColCount = 0, scrollLeft = 0): ViewportTransform {
  return createViewportTransform({
    rowAxis: createAxis({ ids: Array.from({ length: 30 }, (_v, i) => createRowId(`r${i}`)), defaultSize: ROW_H }),
    colAxis: createAxis({ ids: Array.from({ length: 20 }, (_v, i) => createColumnId(`c${i}`)), defaultSize: COL_W }),
    headerWidth,
    headerHeight: HEADER_H,
    frozenRowCount: 1,
    frozenColCount,
    viewportWidth: 500,
    viewportHeight: 300,
    scrollLeft,
    scrollTop: 0,
    overscanX: 0,
    overscanY: 0,
  });
}

describe('DD-073 行番号の列を隠したときの座標', () => {
  it('最初の列が左端から始まり、左端の 1px も見出し・セルとして当たる（行番号・角にならない）', () => {
    const t = transformOf(0);
    expect(t.cellRect(2, 0)).toEqual({ x: 0, y: HEADER_H + 2 * ROW_H, width: COL_W, height: ROW_H });
    expect(t.hitTest(0, HEADER_H + 1)).toMatchObject({ area: 'cell', rowIndex: 0, colIndex: 0 });
    expect(t.hitTest(0, 1)).toMatchObject({ area: 'column-header', colIndex: 0 });
  });

  it('横に送れる幅は列の合計だけになり、最後まで送ると最後の列の右端が表示域の右端に合う', () => {
    expect(transformOf(0).scrollableWidth()).toBe(20 * COL_W);
    const last = transformOf(0, 2, 20 * COL_W - 500).cellRect(5, 19);
    expect(last.x + last.width).toBe(500);
  });

  it('固定列は左端に残り、送った列は固定列の右から当たる', () => {
    const t = transformOf(0, 2, 200);
    expect(t.cellRect(5, 1).x).toBe(COL_W);
    expect(t.hitTest(2 * COL_W - 1, 100)).toMatchObject({ area: 'cell', colIndex: 1 });
    expect(t.hitTest(2 * COL_W, 100)).toMatchObject({ area: 'cell', colIndex: 4 }); // (160 + 200) / 80
  });
});

interface VerticalLine {
  readonly x: number;
  readonly top: number;
}

/** 描いた文字と、縦線（始点と終点の x が同じ stroke）の x・上端を集める。 */
function draw(headerWidth: number): { texts: string[]; verticals: VerticalLine[] } {
  const texts: string[] = [];
  const verticals: VerticalLine[] = [];
  let from: readonly [number, number] = [0, 0];
  let pending: VerticalLine[] = [];
  const target: Record<string, unknown> = {
    measureText: (text: string) => ({ width: text.length * 7 }),
    fillText: (text: string) => texts.push(text),
    beginPath: () => (pending = []),
    moveTo: (x: number, y: number) => (from = [x, y]),
    lineTo: (x: number, y: number) => {
      if (x === from[0] && y !== from[1]) pending.push({ x, top: from[1] });
    },
    stroke: () => verticals.push(...pending),
  };
  const ctx = new Proxy(target, { get: (t, key) => t[key as string] ?? (() => undefined), set: () => true });
  const layer = createBaseLayer({
    ctx: ctx as unknown as CanvasRenderingContext2D,
    store: createChunkStore(),
    headerWidth,
    headerHeight: HEADER_H,
    frozenColCount: 0,
  });
  layer.draw({ transform: transformOf(headerWidth), viewportWidth: 500, viewportHeight: 300, dpr: 1 });
  return { texts, verticals };
}

describe('DD-073 行番号の列を隠したときの描画', () => {
  it('番号と、行番号の列との境界線（見出しから下まで通る線）を描かない。列の見出しとマス自身の左の罫線は残る', () => {
    const hidden = draw(0);
    expect(hidden.texts).toContain('A');
    expect(hidden.texts.filter((text) => /^\d+$/.test(text))).toEqual([]);
    expect(hidden.verticals.filter((line) => line.top < HEADER_H)).toEqual([]);
    expect(hidden.verticals).toContainEqual({ x: 0.5, top: HEADER_H });
  });

  it('幅がある表は、これまでどおり番号と縦の境界線を描く', () => {
    const shown = draw(52);
    expect(shown.texts).toContain('1');
    expect(shown.verticals.filter((line) => line.top < HEADER_H)).toEqual([{ x: 52.5, top: 0 }]);
  });
});
