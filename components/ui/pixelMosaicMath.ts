export type RosetteQuadrant = "NE" | "NW" | "SW" | "SE";

export interface RosetteCircle {
  cx: number;
  cy: number;
  r: number;
  quadrant: RosetteQuadrant;
  ringIndex: number;
}

export type CellDissolveState = "solid" | "rim" | "clear";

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

export function computeCellDissolveState(
  col: number,
  row: number,
  cols: number,
  rows: number,
  progress: number
): CellDissolveState {
  if (!Number.isFinite(progress) || progress <= 0) return "solid";
  if (progress >= 1) return "clear";

  const centerCol = (Math.max(1, cols) - 1) * 0.5;
  const centerRow = (Math.max(1, rows) - 1) * 0.5;
  const maxDist = Math.max(1, Math.hypot(centerCol, centerRow));
  const distNorm = Math.hypot(col - centerCol, row - centerRow) / maxDist;

  const bayerRow = ((row % 4) + 4) % 4;
  const bayerCol = ((col % 4) + 4) % 4;
  const dither = BAYER_4X4[bayerRow][bayerCol];

  const threshold = distNorm * 0.78 + dither * 0.18;
  const sweep = progress * 1.1;
  const rimWidth = 0.048;

  if (sweep >= threshold + rimWidth) {
    return "clear";
  }
  if (sweep >= threshold) {
    return "rim";
  }
  return "solid";
}
