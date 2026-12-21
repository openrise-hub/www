import { describe, expect, it, vi } from "vitest";
import * as THREE from "three";
import { computeDissolveOpacity, prepareDissolveGeometry } from "./heroDissolveGeometry";

describe("heroDissolveGeometry", () => {
  it("converts indexed geometry to non-indexed and disposes the source", () => {
    const indexed = new THREE.BoxGeometry(1, 1, 1);
    expect(indexed.getIndex()).not.toBeNull();
    const disposeSpy = vi.spyOn(indexed, "dispose");

    const prepared = prepareDissolveGeometry(indexed);

    expect(prepared).not.toBe(indexed);
    expect(prepared.getIndex()).toBeNull();
    expect(disposeSpy).toHaveBeenCalledTimes(1);
    prepared.dispose();
  });

  it("populates identical finite per-face attributes across each triangle", () => {
    const source = new THREE.BoxGeometry(1, 1, 1);
    const prepared = prepareDissolveGeometry(source);

    const aAnimation = prepared.getAttribute("aAnimation") as THREE.BufferAttribute;
    const aDisplacement = prepared.getAttribute("aDisplacement") as THREE.BufferAttribute;
    const aCentroid = prepared.getAttribute("aCentroid") as THREE.BufferAttribute;
    const aDrift = prepared.getAttribute("aDrift") as THREE.BufferAttribute;
    const position = prepared.getAttribute("position") as THREE.BufferAttribute;

    expect(aAnimation.itemSize).toBe(2);
    expect(aDisplacement.itemSize).toBe(3);
    expect(aCentroid.itemSize).toBe(3);
    expect(aDrift.itemSize).toBe(3);

    for (let i = 0; i < position.count; i += 3) {
      expect(aAnimation.getY(i)).toBeGreaterThan(0);
      expect(aAnimation.getX(i)).toBe(aAnimation.getX(i + 1));
      expect(aAnimation.getX(i)).toBe(aAnimation.getX(i + 2));
      expect(aAnimation.getY(i)).toBe(aAnimation.getY(i + 1));
      expect(aAnimation.getY(i)).toBe(aAnimation.getY(i + 2));

      expect(aCentroid.getX(i)).toBeCloseTo(aCentroid.getX(i + 1), 6);
      expect(aCentroid.getX(i)).toBeCloseTo(aCentroid.getX(i + 2), 6);
      expect(Number.isFinite(aDisplacement.getX(i))).toBe(true);
      expect(Number.isFinite(aDrift.getY(i))).toBe(true);
    }

    prepared.dispose();
  });

  it("clamps and guards dissolve opacity against NaN and out-of-range values", () => {
    expect(computeDissolveOpacity(0)).toBe(1);
    expect(computeDissolveOpacity(0.5)).toBe(1);
    expect(computeDissolveOpacity(0.9)).toBe(1);
    expect(computeDissolveOpacity(1)).toBe(0);
    expect(computeDissolveOpacity(2)).toBe(0);
    expect(computeDissolveOpacity(-1)).toBe(1);
    expect(computeDissolveOpacity(Number.NaN)).toBe(1);
    expect(computeDissolveOpacity(Number.POSITIVE_INFINITY)).toBe(1);
    const mid = computeDissolveOpacity(0.95);
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(1);
  });
});
