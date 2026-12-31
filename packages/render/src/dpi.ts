// 高 DPI（devicePixelRatio）ユーティリティ（計画書 §12.4）。
// DOM 非依存の純粋関数のみ。実際の Canvas 確保・scale 適用は base-layer / main が行う。
//
// 方針: バッキングストア = CSS サイズ × DPR。コンテキストは scale(dpr, dpr) 済みとし、
// 描画座標は CSS px で統一する。1px 罫線は device pixel へ snap して非整数 DPR でも
// にじまないようにする（DD-002 の「round+0.5」を DPR 対応へ一般化したもの）。

/** CSS ピクセルの幅・高さ。 */
export interface PixelSize {
  readonly width: number;
  readonly height: number;
}

/** 有効な DPR を返す（0・NaN・負値は 1 に丸める）。 */
export function normalizeDpr(dpr: number): number {
  return Number.isFinite(dpr) && dpr > 0 ? dpr : 1;
}

/** Canvas の表示原点を最寄りの実画素へ移す CSS offset（最大 0.5 device px）。 */
export function devicePixelOffset(cssOrigin: number, dpr: number): number {
  const d = normalizeDpr(dpr);
  return Math.round(cssOrigin * d) / d - cssOrigin;
}

/** CSS サイズからバッキングストア（実ピクセル）サイズを算出する。 */
export function backingSize(cssSize: PixelSize, dpr: number): PixelSize {
  const d = normalizeDpr(dpr);
  return {
    width: Math.round(cssSize.width * d),
    height: Math.round(cssSize.height * d),
  };
}

/**
 * CSS 座標の境目が当たる実画素の番号（DD-074）。罫線・指定罫線・状態表示の枠・背景は、どれもこの番号にそろえる
 * （別々に丸めると、線の画素に背景が重なって線が薄くなる）。境目がちょうど半画素のとき、「マスの x + 幅」と「次のマスの x」は
 * 小数のスクロール位置で最後の桁が割れるので、わずかに足してから丸めて同じ番号にする。
 */
export function devicePixelAt(css: number, dpr: number): number {
  return Math.round(css * normalizeDpr(dpr) + 1e-6);
}

/** 矩形の 4 辺を実画素の境目へそろえる（DD-074）。左上の端は境目の線の画素から始まり、右下の端は次の境目の線の手前で終わる。 */
export function snapRectToDevice(
  rect: { readonly x: number; readonly y: number; readonly width: number; readonly height: number },
  dpr: number,
): { x: number; y: number; width: number; height: number } {
  const d = normalizeDpr(dpr);
  const left = devicePixelAt(rect.x, d);
  const top = devicePixelAt(rect.y, d);
  return {
    x: left / d,
    y: top / d,
    width: (devicePixelAt(rect.x + rect.width, d) - left) / d,
    height: (devicePixelAt(rect.y + rect.height, d) - top) / d,
  };
}

/**
 * scale(dpr, dpr) 済みコンテキストで device 1px の罫線を描くための CSS 座標を返す。
 * device 上で `round(css*dpr) + 0.5` になるよう CSS 座標へ逆算する。
 * これに `deviceLineWidth(dpr)` を lineWidth に使うと、任意 DPR で 1 device px のくっきり線になる。
 */
export function snapToDevice(css: number, dpr: number): number {
  const d = normalizeDpr(dpr);
  return (devicePixelAt(css, d) + 0.5) / d;
}

/** scale(dpr, dpr) 済みコンテキストで device 1px 相当の lineWidth（CSS 単位）。 */
export function deviceLineWidth(dpr: number): number {
  return 1 / normalizeDpr(dpr);
}
