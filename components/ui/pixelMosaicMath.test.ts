import { describe, expect, it } from "vitest";
import {
  BAYER_4X4,
  computeCellDissolveState,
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
});
