import { describe, expect, it } from "vitest";
import {
  BAYER_4X4,
  DISSOLVE_RIM_WIDTH,
  DISSOLVE_SWEEP_SCALE,
  MOSAIC_RIM_RGBA,
  applyMosaicDissolveStep,
  buildSortedCellThresholds,
  buildStaticMosaicPixels,
  computeCellDissolveState,
  findThresholdIndex,
  generateRosetteCircles,
  hashCellTone,
} from "./pixelMosaicMath";

describe("pixelMosaicMath", () => {
  it("exposes a normalized 4x4 Bayer threshold matrix", () => {
    expect(BAYER_4X4.length).toBe(4);
    for (const row of BAYER_4X4) {
      expect(row.length).toBe(4);
      for (const value of row) {
        expect(value).toBeGreaterThanOrEqual(0);
        expect(value).toBeLessThan(1);
      }
    }
  });

  it("generates symmetrical tangent rosette circles across four quadrants", () => {
    const ringsPerQuadrant = 14;
    const circles = generateRosetteCircles(150, ringsPerQuadrant);
    expect(circles.length).toBe(4 * ringsPerQuadrant);

    const quadrants = new Set(circles.map((c) => c.quadrant));
    expect(quadrants.size).toBe(4);

    for (const circle of circles) {
      expect(Number.isFinite(circle.cx)).toBe(true);
      expect(Number.isFinite(circle.cy)).toBe(true);
      expect(Number.isFinite(circle.r)).toBe(true);
      expect(circle.r).toBeGreaterThan(0);
      expect(Math.hypot(circle.cx, circle.cy)).toBeCloseTo(circle.r * Math.SQRT2, 5);
    }

    const ne = circles.find((c) => c.quadrant === "NE" && c.ringIndex === 0)!;
    const sw = circles.find((c) => c.quadrant === "SW" && c.ringIndex === 0)!;
    expect(ne.cx).toBeCloseTo(-sw.cx, 5);
    expect(ne.cy).toBeCloseTo(-sw.cy, 5);
    expect(ne.r).toBeCloseTo(sw.r, 5);
  });

  it("dissolves radially from center to corners with an active rim frontier", () => {
    const cols = 40;
    const rows = 24;
    const centerCol = Math.floor(cols / 2);
    const centerRow = Math.floor(rows / 2);

    expect(computeCellDissolveState(centerCol, centerRow, cols, rows, 0)).toBe("solid");
    expect(computeCellDissolveState(0, 0, cols, rows, 0)).toBe("solid");

    expect(computeCellDissolveState(centerCol, centerRow, cols, rows, 1)).toBe("clear");
    expect(computeCellDissolveState(0, 0, cols, rows, 1)).toBe("clear");

    const midProgress = 0.42;
    expect(computeCellDissolveState(centerCol, centerRow, cols, rows, midProgress)).toBe("clear");
    expect(computeCellDissolveState(0, 0, cols, rows, midProgress)).toBe("solid");

    let rimCount = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (computeCellDissolveState(c, r, cols, rows, midProgress) === "rim") {
          rimCount++;
        }
      }
    }
    expect(rimCount).toBeGreaterThan(0);
  });

  it("produces deterministic cell hash values in [0, 1)", () => {
    const a = hashCellTone(7, 13);
    const b = hashCellTone(7, 13);
    expect(a).toBe(b);
    expect(a).toBeGreaterThanOrEqual(0);
    expect(a).toBeLessThan(1);
  });

  it("builds sorted thresholds whose binary-search ranges match computeCellDissolveState", () => {
    const cols = 32;
    const rows = 20;
    const total = cols * rows;
    const sorted = buildSortedCellThresholds(cols, rows);

    expect(sorted.thresholds.length).toBe(total);
    expect(sorted.cellIndices.length).toBe(total);

    let nonDecreasing = true;
    for (let i = 1; i < total; i++) {
      if (sorted.thresholds[i] < sorted.thresholds[i - 1]) {
        nonDecreasing = false;
        break;
      }
    }
    expect(nonDecreasing).toBe(true);

    for (const progress of [0, 0.25, 0.5, 0.75, 1]) {
      const clearEnd =
        progress <= 0
          ? 0
          : progress >= 1
            ? total
            : findThresholdIndex(sorted.thresholds, progress * DISSOLVE_SWEEP_SCALE - DISSOLVE_RIM_WIDTH);
      const rimEnd =
        progress <= 0
          ? 0
          : progress >= 1
            ? total
            : findThresholdIndex(sorted.thresholds, progress * DISSOLVE_SWEEP_SCALE);

      let matchesAll = true;
      for (let i = 0; i < total; i++) {
        const cellIndex = sorted.cellIndices[i];
        const col = cellIndex % cols;
        const row = Math.floor(cellIndex / cols);
        const derived = i < clearEnd ? "clear" : i < rimEnd ? "rim" : "solid";
        const expected = computeCellDissolveState(col, row, cols, rows, progress);
        if (derived !== expected) {
          matchesAll = false;
          break;
        }
      }
      expect(matchesAll, `progress=${progress}`).toBe(true);
    }
  });

  it("builds deterministic opaque RGBA mosaic pixels with distinct band colors", () => {
    const cols = 16;
    const rows = 20;
    const pixelsA = buildStaticMosaicPixels(cols, rows);
    const pixelsB = buildStaticMosaicPixels(cols, rows);

    expect(pixelsA).toBeInstanceOf(Uint8ClampedArray);
    expect(pixelsA.length).toBe(cols * rows * 4);
    expect(pixelsA).toEqual(pixelsB);

    for (let i = 3; i < pixelsA.length; i += 4) {
      expect(pixelsA[i]).toBe(255);
    }

    let charcoalCount = 0;
    let bandCount = 0;
    for (let r = 0; r < rows; r++) {
      const inBand = (r + 0.5) / rows >= 0.56 && (r + 0.5) / rows <= 0.8;
      for (let c = 0; c < cols; c++) {
        const offset = (r * cols + c) * 4;
        const red = pixelsA[offset];
        const green = pixelsA[offset + 1];
        const blue = pixelsA[offset + 2];
        if (inBand) {
          bandCount++;
          expect(blue >= red || (red > 90 && green > 90)).toBe(true);
        } else {
          charcoalCount++;
          expect(blue <= red || (red < 70 && green < 70)).toBe(true);
        }
      }
    }

    expect(charcoalCount).toBeGreaterThan(0);
    expect(bandCount).toBeGreaterThan(0);
  });

  it("applies incremental dissolve steps and rewinds cleanly from basePixels", () => {
    const cols = 10;
    const rows = 8;
    const total = cols * rows;
    const basePixels = buildStaticMosaicPixels(cols, rows);
    const pixels = new Uint8ClampedArray(basePixels);
    const sorted = buildSortedCellThresholds(cols, rows);

    const noChange = applyMosaicDissolveStep(pixels, basePixels, sorted, 0, 0, 0, 0);
    expect(noChange).toBe(false);
    expect(pixels).toEqual(basePixels);

    const changed = applyMosaicDissolveStep(pixels, basePixels, sorted, 0, 0, 10, 18);
    expect(changed).toBe(true);

    for (let i = 0; i < total; i++) {
      const off = sorted.cellIndices[i] * 4;
      if (i < 10) {
        expect(pixels[off]).toBe(0);
        expect(pixels[off + 1]).toBe(0);
        expect(pixels[off + 2]).toBe(0);
        expect(pixels[off + 3]).toBe(0);
      } else if (i < 18) {
        expect(pixels[off]).toBe(MOSAIC_RIM_RGBA[0]);
        expect(pixels[off + 1]).toBe(MOSAIC_RIM_RGBA[1]);
        expect(pixels[off + 2]).toBe(MOSAIC_RIM_RGBA[2]);
        expect(pixels[off + 3]).toBe(MOSAIC_RIM_RGBA[3]);
      } else {
        expect(pixels[off]).toBe(basePixels[off]);
        expect(pixels[off + 1]).toBe(basePixels[off + 1]);
        expect(pixels[off + 2]).toBe(basePixels[off + 2]);
        expect(pixels[off + 3]).toBe(255);
      }
    }

    const rewound = applyMosaicDissolveStep(pixels, basePixels, sorted, 10, 18, 2, 5);
    expect(rewound).toBe(true);
    for (let i = 0; i < total; i++) {
      const off = sorted.cellIndices[i] * 4;
      if (i < 2) {
        expect(pixels[off + 3]).toBe(0);
      } else if (i < 5) {
        expect(pixels[off]).toBe(MOSAIC_RIM_RGBA[0]);
        expect(pixels[off + 1]).toBe(MOSAIC_RIM_RGBA[1]);
        expect(pixels[off + 2]).toBe(MOSAIC_RIM_RGBA[2]);
        expect(pixels[off + 3]).toBe(255);
      } else {
        expect(pixels[off]).toBe(basePixels[off]);
        expect(pixels[off + 1]).toBe(basePixels[off + 1]);
        expect(pixels[off + 2]).toBe(basePixels[off + 2]);
        expect(pixels[off + 3]).toBe(255);
      }
    }
  });
});
