import { describe, expect, it } from "vitest";
import {
  HERO_CAMERA_DISTANCE,
  HERO_CAMERA_FOV_DEG,
  HERO_OFFSCREEN_MARGIN_PX,
  HERO_VERTICAL_OPTICAL_OFFSET,
  computeCompactHeadlineScrollState,
  computeHeadlineFrustum,
  computeHeadlineWorldY,
} from "./heroHeadlineLayout";

describe("heroHeadlineLayout", () => {
  it("computes positive finite frustum dimensions and guards invalid inputs", () => {
    const expectedH =
      2 * Math.tan(((HERO_CAMERA_FOV_DEG * Math.PI) / 180) / 2) * HERO_CAMERA_DISTANCE;
    const frustum = computeHeadlineFrustum(390, 844);

    expect(frustum.frustumH).toBeCloseTo(expectedH, 6);
    expect(frustum.frustumW).toBeCloseTo(expectedH * (390 / 844), 6);

    const zeroH = computeHeadlineFrustum(390, 0);
    expect(Number.isFinite(zeroH.frustumH)).toBe(true);
    expect(Number.isFinite(zeroH.frustumW)).toBe(true);
    expect(zeroH.frustumH).toBeCloseTo(expectedH, 6);
    expect(zeroH.frustumW).toBeGreaterThan(0);

    const nanInput = computeHeadlineFrustum(Number.NaN, Number.POSITIVE_INFINITY);
    expect(Number.isFinite(nanInput.frustumH)).toBe(true);
    expect(Number.isFinite(nanInput.frustumW)).toBe(true);
    expect(nanInput.frustumH).toBeCloseTo(expectedH, 6);
    expect(nanInput.frustumW).toBeGreaterThan(0);
  });

  it("maps viewport Y coordinates to world Y with optical offset", () => {
    const viewHeight = 800;
    const frustumH = 2.838;
    const scale = 0.85;

    const centerY = computeHeadlineWorldY(400, viewHeight, frustumH, scale);
    expect(centerY).toBeCloseTo(-HERO_VERTICAL_OPTICAL_OFFSET * scale, 6);

    const upperY = computeHeadlineWorldY(200, viewHeight, frustumH, scale);
    const lowerY = computeHeadlineWorldY(600, viewHeight, frustumH, scale);

    expect(upperY).toBeGreaterThan(centerY);
    expect(lowerY).toBeLessThan(centerY);
    expect(upperY - centerY).toBeCloseTo(frustumH * 0.25, 6);
    expect(centerY - lowerY).toBeCloseTo(frustumH * 0.25, 6);

    expect(
      Number.isFinite(computeHeadlineWorldY(Number.NaN, 0, Number.NaN, Number.NaN))
    ).toBe(true);
  });

  it("tracks compact hero slot 1:1 upward with scrollY", () => {
    const viewHeight = 800;
    const slotHeight = 160;
    const baseSlotCenterDocY = 400;
    const frustumH = computeHeadlineFrustum(390, viewHeight).frustumH;
    const scale = 0.72;

    const atTop = computeCompactHeadlineScrollState({
      baseSlotCenterDocY,
      slotHeight,
      scrollY: 0,
      viewHeight,
      frustumH,
      scale,
    });

    expect(atTop.posY).toBeCloseTo(
      computeHeadlineWorldY(baseSlotCenterDocY, viewHeight, frustumH, scale),
      6
    );
    expect(atTop.opacity).toBe(1);
    expect(atTop.visible).toBe(true);

    const at100 = computeCompactHeadlineScrollState({
      baseSlotCenterDocY,
      slotHeight,
      scrollY: 100,
      viewHeight,
      frustumH,
      scale,
    });
    const at200 = computeCompactHeadlineScrollState({
      baseSlotCenterDocY,
      slotHeight,
      scrollY: 200,
      viewHeight,
      frustumH,
      scale,
    });

    expect(at100.posY - atTop.posY).toBeCloseTo((100 / viewHeight) * frustumH, 6);
    expect(at200.posY - at100.posY).toBeCloseTo((100 / viewHeight) * frustumH, 6);
    expect(at100.visible).toBe(true);
    expect(at100.opacity).toBe(1);
    expect(at200.visible).toBe(true);
    expect(at200.opacity).toBe(1);
  });

  it("handles overscroll and hides cleanly once past the viewport", () => {
    const viewHeight = 800;
    const slotHeight = 160;
    const baseSlotCenterDocY = 400;
    const frustumH = computeHeadlineFrustum(390, viewHeight).frustumH;
    const scale = 0.72;

    const atTop = computeCompactHeadlineScrollState({
      baseSlotCenterDocY,
      slotHeight,
      scrollY: 0,
      viewHeight,
      frustumH,
      scale,
    });
    const overscroll = computeCompactHeadlineScrollState({
      baseSlotCenterDocY,
      slotHeight,
      scrollY: -40,
      viewHeight,
      frustumH,
      scale,
    });

    expect(overscroll.posY).toBeLessThan(atTop.posY);
    expect(atTop.posY - overscroll.posY).toBeCloseTo((40 / viewHeight) * frustumH, 6);
    expect(overscroll.visible).toBe(true);
    expect(overscroll.opacity).toBe(1);

    const exactHiddenScrollY =
      baseSlotCenterDocY + slotHeight / 2 + HERO_OFFSCREEN_MARGIN_PX;
    const justBeforeHidden = computeCompactHeadlineScrollState({
      baseSlotCenterDocY,
      slotHeight,
      scrollY: exactHiddenScrollY - 1,
      viewHeight,
      frustumH,
      scale,
    });
    const hidden = computeCompactHeadlineScrollState({
      baseSlotCenterDocY,
      slotHeight,
      scrollY: exactHiddenScrollY,
      viewHeight,
      frustumH,
      scale,
    });

    expect(justBeforeHidden.visible).toBe(true);
    expect(justBeforeHidden.opacity).toBe(1);
    expect(hidden.visible).toBe(false);
    expect(hidden.opacity).toBe(0);
  });

  it("returns finite values for non-finite compact scroll inputs", () => {
    const state = computeCompactHeadlineScrollState({
      baseSlotCenterDocY: Number.NaN,
      slotHeight: Number.NEGATIVE_INFINITY,
      scrollY: Number.NaN,
      viewHeight: 0,
      frustumH: Number.POSITIVE_INFINITY,
      scale: Number.NaN,
    });

    expect(Number.isFinite(state.posY)).toBe(true);
    expect(Number.isFinite(state.opacity)).toBe(true);
    expect(typeof state.visible).toBe("boolean");
  });
});
