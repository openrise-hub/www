export type RosetteQuadrant = "NE" | "NW" | "SW" | "SE";

export interface RosetteCircle {
  cx: number;
  cy: number;
  r: number;
  quadrant: RosetteQuadrant;
  ringIndex: number;
}

export type CellDissolveState = "solid" | "rim" | "clear";

export interface SortedCellThresholds {
  cols: number;
  rows: number;
  thresholds: Float64Array;
  cellIndices: Uint32Array;
}

export const DISSOLVE_SWEEP_SCALE = 1.1;
export const DISSOLVE_RIM_WIDTH = 0.048;
export const MOSAIC_RIM_RGBA = [249, 233, 0, 255] as const;

const CHARCOAL_RGB: readonly (readonly [number, number, number])[] = [
  [24, 24, 23],
  [29, 29, 28],
  [34, 34, 32],
  [39, 39, 37],
  [44, 44, 42],
  [50, 50, 47],
];

const BAND_RGB: readonly (readonly [number, number, number])[] = [
  [36, 45, 50],
  [43, 54, 61],
  [50, 63, 71],
  [58, 73, 82],
  [66, 83, 93],
  [32, 40, 45],
];

const BAND_YELLOW_RGB: readonly [number, number, number] = [113, 115, 40];
const CHARCOAL_YELLOW_RGB: readonly [number, number, number] = [63, 61, 23];

export const BAYER_4X4: readonly (readonly number[])[] = [
  [0 / 16, 8 / 16, 2 / 16, 10 / 16],
  [12 / 16, 4 / 16, 14 / 16, 6 / 16],
  [3 / 16, 11 / 16, 1 / 16, 9 / 16],
  [15 / 16, 7 / 16, 13 / 16, 5 / 16],
];

const QUADRANTS: readonly { id: RosetteQuadrant; sx: number; sy: number }[] = [
  { id: "NE", sx: 1, sy: -1 },
  { id: "NW", sx: -1, sy: -1 },
  { id: "SW", sx: -1, sy: 1 },
  { id: "SE", sx: 1, sy: 1 },
];

export function generateRosetteCircles(
  maxRadius: number,
  ringsPerQuadrant = 14
): RosetteCircle[] {
  const safeMax = Number.isFinite(maxRadius) && maxRadius > 0 ? maxRadius : 120;
  const safeCount = Math.max(1, Math.floor(ringsPerQuadrant));
  const circles: RosetteCircle[] = [];

  for (const q of QUADRANTS) {
    for (let i = 0; i < safeCount; i++) {
      const t = safeCount === 1 ? 1 : (i + 1) / safeCount;
      const r = safeMax * (0.14 + 0.86 * t);
      circles.push({
        cx: q.sx * r,
        cy: q.sy * r,
        r,
        quadrant: q.id,
        ringIndex: i,
      });
    }
  }

  return circles;
}

export function hashCellTone(col: number, row: number): number {
  let n = Math.imul(col | 0, 374761393) + Math.imul(row | 0, 668265263);
  n = (n ^ (n >>> 13)) | 0;
  n = Math.imul(n, 1274126177);
  n = (n ^ (n >>> 16)) >>> 0;
  return n / 4294967296;
}

export function computeCellThreshold(
  col: number,
  row: number,
  cols: number,
  rows: number
): number {
  const centerCol = (Math.max(1, cols) - 1) * 0.5;
  const centerRow = (Math.max(1, rows) - 1) * 0.5;
  const maxDist = Math.max(1, Math.hypot(centerCol, centerRow));
  const distNorm = Math.hypot(col - centerCol, row - centerRow) / maxDist;

  const bayerRow = ((row % 4) + 4) % 4;
  const bayerCol = ((col % 4) + 4) % 4;
  const dither = BAYER_4X4[bayerRow][bayerCol];

  return distNorm * 0.78 + dither * 0.18;
}

export function computeCellDissolveState(
  col: number,
  row: number,
  cols: number,
  rows: number,
  progress: number
): CellDissolveState {
  if (!Number.isFinite(progress) || progress <= 0) return "solid";
  if (progress >= 1) return "clear";

  const threshold = computeCellThreshold(col, row, cols, rows);
  const sweep = progress * DISSOLVE_SWEEP_SCALE;

  if (threshold <= sweep - DISSOLVE_RIM_WIDTH) {
    return "clear";
  }
  if (threshold <= sweep) {
    return "rim";
  }
  return "solid";
}

export function buildSortedCellThresholds(
  cols: number,
  rows: number
): SortedCellThresholds {
  const safeCols = Math.max(0, Math.floor(cols));
  const safeRows = Math.max(0, Math.floor(rows));
  const total = safeCols * safeRows;
  const rawThresholds = new Float64Array(total);
  const order = new Array<number>(total);

  for (let r = 0; r < safeRows; r++) {
    const rowOffset = r * safeCols;
    for (let c = 0; c < safeCols; c++) {
      const idx = rowOffset + c;
      rawThresholds[idx] = computeCellThreshold(c, r, safeCols, safeRows);
      order[idx] = idx;
    }
  }

  order.sort((a, b) => rawThresholds[a] - rawThresholds[b]);

  const thresholds = new Float64Array(total);
  const cellIndices = new Uint32Array(total);
  for (let i = 0; i < total; i++) {
    const cellIdx = order[i];
    cellIndices[i] = cellIdx;
    thresholds[i] = rawThresholds[cellIdx];
  }

  return { cols: safeCols, rows: safeRows, thresholds, cellIndices };
}

export function findThresholdIndex(thresholds: Float64Array, target: number): number {
  let lo = 0;
  let hi = thresholds.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (thresholds[mid] <= target) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }
  return lo;
}

export function buildStaticMosaicPixels(cols: number, rows: number): Uint8ClampedArray {
  const safeCols = Math.max(0, Math.floor(cols));
  const safeRows = Math.max(0, Math.floor(rows));
  const pixels = new Uint8ClampedArray(safeCols * safeRows * 4);
  if (safeCols === 0 || safeRows === 0) return pixels;

  const bandTop = safeRows * 0.56;
  const bandBottom = safeRows * 0.8;

  for (let r = 0; r < safeRows; r++) {
    const cellCenter = r + 0.5;
    const inBand = cellCenter >= bandTop && cellCenter <= bandBottom;
    const rowOffset = r * safeCols;

    for (let c = 0; c < safeCols; c++) {
      const h = hashCellTone(c, r);
      const h2 = hashCellTone(c + 137, r + 293);

      let rgb: readonly [number, number, number];
      if (inBand) {
        rgb = h2 > 0.972 ? BAND_YELLOW_RGB : BAND_RGB[Math.floor(h * BAND_RGB.length)];
      } else if (h2 > 0.991) {
        rgb = CHARCOAL_YELLOW_RGB;
      } else {
        rgb = CHARCOAL_RGB[Math.floor(h * CHARCOAL_RGB.length)];
      }

      const off = (rowOffset + c) * 4;
      pixels[off] = rgb[0];
      pixels[off + 1] = rgb[1];
      pixels[off + 2] = rgb[2];
      pixels[off + 3] = 255;
    }
  }

  return pixels;
}

export function applyMosaicDissolveStep(
  pixels: Uint8ClampedArray,
  basePixels: Uint8ClampedArray,
  sorted: SortedCellThresholds,
  prevClearEnd: number,
  prevRimEnd: number,
  nextClearEnd: number,
  nextRimEnd: number
): boolean {
  const total = sorted.cellIndices.length;
  const clampedNextClear = Math.max(0, Math.min(total, nextClearEnd));
  const clampedNextRim = Math.max(clampedNextClear, Math.min(total, nextRimEnd));
  let startClear = Math.max(0, Math.min(total, prevClearEnd));
  let startRim = Math.max(startClear, Math.min(total, prevRimEnd));

  if (clampedNextClear < startClear || clampedNextRim < startRim) {
    pixels.set(basePixels);
    startClear = 0;
    startRim = 0;
  }

  let changed = false;

  for (let i = startClear; i < clampedNextClear; i++) {
    const off = sorted.cellIndices[i] * 4;
    pixels[off] = 0;
    pixels[off + 1] = 0;
    pixels[off + 2] = 0;
    pixels[off + 3] = 0;
    changed = true;
  }

  const rimStart = Math.max(clampedNextClear, startRim);
  for (let i = rimStart; i < clampedNextRim; i++) {
    const off = sorted.cellIndices[i] * 4;
    pixels[off] = MOSAIC_RIM_RGBA[0];
    pixels[off + 1] = MOSAIC_RIM_RGBA[1];
    pixels[off + 2] = MOSAIC_RIM_RGBA[2];
    pixels[off + 3] = MOSAIC_RIM_RGBA[3];
    changed = true;
  }

  return changed;
}
