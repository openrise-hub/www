import { describe, expect, it } from "vitest";
import { computeCardSlice, createWordboxPath } from "./wordboxPath";

describe("computeCardSlice", () => {
  it("returns full outer path when circle is outside the card", () => {
    const result = computeCardSlice(260, 140, -500, -500, 100, 14);
    expect(result.pathA.startsWith("M ")).toBe(true);
    expect(result.pathA.endsWith(" Z")).toBe(true);
    expect(result.pathB).toBe("");
    expect(result.sliceLine).toBe("");
    expect(result.pathA).not.toContain("NaN");
  });

  it("returns full inner path when circle encloses the card", () => {
    const result = computeCardSlice(260, 140, 130, 70, 500, 14);
    expect(result.pathA).toBe("");
    expect(result.pathB.startsWith("M ")).toBe(true);
    expect(result.pathB.endsWith(" Z")).toBe(true);
    expect(result.sliceLine).toBe("");
    expect(result.pathB).not.toContain("NaN");
  });

  it("splits card into valid arc paths when circle intersects two edges", () => {
    const result = computeCardSlice(260, 140, 0, 70, 120, 14);
    expect(result.pathA.startsWith("M ")).toBe(true);
    expect(result.pathA).toContain(" A ");
    expect(result.pathA.endsWith(" Z")).toBe(true);
    expect(result.pathB.startsWith("M ")).toBe(true);
    expect(result.pathB).toContain(" A ");
    expect(result.pathB.endsWith(" Z")).toBe(true);
    expect(result.sliceLine.startsWith("M ")).toBe(true);
    expect(result.sliceLine).toContain(" A ");
    expect(`${result.pathA} ${result.pathB} ${result.sliceLine}`).not.toContain("NaN");
  });

  it("returns outer path from createWordboxPath helper", () => {
    const full = computeCardSlice(200, 120, 0, 60, 90, 12);
    expect(createWordboxPath(200, 120, 0, 60, 90, 12)).toBe(full.pathA);
  });
});
