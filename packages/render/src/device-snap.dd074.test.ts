// DD-074 unit: 背景の塗りが罫線の画素に重ならず、線の手前まで隙間なく届く（非整数 DPR・小数のスクロール位置）。
// 実際の画素は E2E（crisp-lines.spec.ts）が確かめる。

import { describe, expect, it } from 'vitest';

import { createMergeIndex } from '@nanairo-sheet/selection';
import { createColumnId, createRowId } from '@nanairo-sheet/types';

import { createAxis } from './axis';
import { createBaseLayer } from './base-layer';
import { borderBand } from './border-layer';
import { createChunkStore } from './chunk-store';
import { devicePixelAt, snapToDevice } from './dpi';
import { createViewportTransform } from './viewport';

const DPRS = [1, 1.25, 1.5, 1.75, 2];
// 1.25 の表示では 0.8px 刻みで止まる。どれも境目がちょうど半画素になる行・列を含む。
const SCROLLS = [0, 0.8, 7.2, 33.6, 100.8];

it('境目の番号は、足し算の順が違っても同じになり、罫線・指定罫線と一致する', () => {
  for (const dpr of DPRS) for (const scroll of SCROLLS) for (let i = 0; i < 200; i += 1) {
    const here = 24 + i * 22 - scroll;
    const next = 24 + (i + 1) * 22 - scroll;
    const pixel = devicePixelAt(next, dpr);
    expect(devicePixelAt(here + 22, dpr)).toBe(pixel);
    expect(snapToDevice(next, dpr) * dpr).toBeCloseTo(pixel + 0.5, 6);
    expect(borderBand(next, 1 / dpr, dpr).start * dpr).toBeCloseTo(pixel, 6);
  }
});

interface Fill {
  readonly color: string;
  readonly box: readonly [number, number, number, number];
}

describe('塗る矩形（device px）', () => {
  for (const dpr of DPRS) it(`値による書式・結合・行とセルの背景が、線の画素の内側をちょうど埋める（DPR ${dpr}）`, () => {
    for (const scroll of SCROLLS) {
      const transform = createViewportTransform({
        rowAxis: createAxis({ ids: Array.from({ length: 40 }, (_v, i) => createRowId(`r${i}`)), defaultSize: 22 }),
        colAxis: createAxis({ ids: Array.from({ length: 30 }, (_v, i) => createColumnId(`c${i}`)), defaultSize: 27 }),
        headerWidth: 0, headerHeight: 24, frozenRowCount: 0, frozenColCount: 0,
        viewportWidth: 500, viewportHeight: 300, scrollLeft: scroll, scrollTop: scroll, overscanX: 0, overscanY: 0,
      });
      const fills: Fill[] = [];
      let fillStyle = '';
      const ctx = new Proxy({} as Record<string, unknown>, {
        get: (_t, key) => {
          if (key === 'measureText') return () => ({ width: 5 });
          if (key === 'fillRect') return (x: number, y: number, w: number, h: number) => fills.push({ color: fillStyle, box: [x * dpr, y * dpr, (x + w) * dpr, (y + h) * dpr] });
          return () => undefined;
        },
        set: (_t, key, value) => {
          if (key === 'fillStyle') fillStyle = String(value);
          return true;
        },
      }) as unknown as CanvasRenderingContext2D;
      const store = createChunkStore();
      store.set(6, 6, 'x');
      const base = createBaseLayer({
        ctx, headerWidth: 0, headerHeight: 24,
        store,
        getCellStyle: (_col, value) => (value === 'x' ? { cellBackground: 'value' } : undefined),
        rowBackground: (row) => (row === 8 ? 'row' : undefined),
        cellBackgroundsInRow: (row) => (row === 7 ? [{ colIndex: 7, color: 'cell' }] : row === 9 ? [{ colIndex: 7, color: 'merge' }] : undefined),
        mergedRanges: () => createMergeIndex([{ rowStart: 9, rowEnd: 11, colStart: 7, colEnd: 9 }]),
      });
      base.draw({ transform, dpr, viewportWidth: 500, viewportHeight: 300 });
      const edges = (r: number, c: number, r2 = r + 1, c2 = c + 1): number[] => [
        devicePixelAt(transform.cellRect(r, c).x, dpr), devicePixelAt(transform.cellRect(r, c).y, dpr),
        devicePixelAt(transform.cellRect(r2, c2).x, dpr), devicePixelAt(transform.cellRect(r2, c2).y, dpr),
      ];
      const last = (color: string): readonly number[] => fills.filter((f) => f.color === color).at(-1)!.box;
      const near = (got: readonly number[], want: readonly number[]): void => got.forEach((v, i) => expect(v).toBeCloseTo(want[i]!, 6));
      const value = edges(6, 6);
      near(last('value'), [value[0]! + 1, value[1]! + 1, value[2]!, value[3]!]); // 罫線の後に塗る: 左と上の線を空ける
      near(last('cell'), edges(7, 7)); // 罫線の前に塗る: 線の画素から始まってよい（線が上に載る）
      expect(last('row')[1]).toBeCloseTo(edges(8, 0)[1]!, 6);
      expect(last('row')[3]).toBeCloseTo(edges(8, 0)[3]!, 6);
      const merge = edges(9, 7, 11, 9);
      near(last('merge'), [merge[0]! + 1, merge[1]! + 1, merge[2]!, merge[3]!]);
    }
  });
});
