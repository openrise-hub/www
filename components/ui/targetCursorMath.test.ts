import { describe, expect, it } from "vitest";
import {
  computeCornerTargets,
  computeRestingCornerOffsets,
  isTargetBlockedByInert,
  lerpCornerOffsets,
  shouldPromoteCursorForToggle,
} from "./targetCursorMath";

describe("targetCursorMath", () => {
  it("computes the four exact target corner coordinates around a rect", () => {
    const targets = computeCornerTargets(
      { left: 100, top: 200, right: 300, bottom: 260 },
      3,
      12
    );

    expect(targets).toEqual([
      { x: 97, y: 197 },
      { x: 291, y: 197 },
      { x: 291, y: 251 },
      { x: 97, y: 251 },
    ]);
  });

  it("computes the four resting relative corner offsets", () => {
    expect(computeRestingCornerOffsets(12)).toEqual([
      { x: -18, y: -18 },
      { x: 6, y: -18 },
      { x: 6, y: 6 },
      { x: -18, y: 6 },
    ]);
  });

  it("lerps relative corner offsets cleanly for strength 0, 0.5, and 1", () => {
    const current = computeRestingCornerOffsets(12);
    const targets = computeCornerTargets(
      { left: 100, top: 200, right: 300, bottom: 260 },
      3,
      12
    );
    const cursorX = 150;
    const cursorY = 220;

    const atZero = lerpCornerOffsets(current, targets, cursorX, cursorY, 0);
    expect(atZero).toEqual(current);

    const atHalf = lerpCornerOffsets(current, targets, cursorX, cursorY, 0.5);
    expect(atHalf[0]).toEqual({ x: -35.5, y: -20.5 });
    expect(atHalf[1]).toEqual({ x: 73.5, y: -20.5 });
    expect(atHalf[2]).toEqual({ x: 73.5, y: 18.5 });
    expect(atHalf[3]).toEqual({ x: -35.5, y: 18.5 });

    const atOne = lerpCornerOffsets(current, targets, cursorX, cursorY, 1);
    expect(atOne).toEqual([
      { x: -53, y: -23 },
      { x: 141, y: -23 },
      { x: 141, y: 31 },
      { x: -53, y: 31 },
    ]);

    for (const point of [...atZero, ...atHalf, ...atOne]) {
      expect(Number.isFinite(point.x)).toBe(true);
      expect(Number.isFinite(point.y)).toBe(true);
    }
  });

  it("promotes the cursor only when another element opens in the top layer", () => {
    const cursorEl = {} as Element;
    const modalEl = {} as Element;

    const openOther = { target: modalEl, newState: "open" } as unknown as Event;
    const closeOther = { target: modalEl, newState: "closed" } as unknown as Event;
    const openSelf = { target: cursorEl, newState: "open" } as unknown as Event;
    const missingState = { target: modalEl } as unknown as Event;

    expect(shouldPromoteCursorForToggle(openOther, cursorEl)).toBe(true);
    expect(shouldPromoteCursorForToggle(closeOther, cursorEl)).toBe(false);
    expect(shouldPromoteCursorForToggle(openSelf, cursorEl)).toBe(false);
    expect(shouldPromoteCursorForToggle(missingState, cursorEl)).toBe(false);
  });

  it("detects targets blocked by an inert ancestor", () => {
    const inertTarget = {
      closest: (selector: string) => (selector === "[inert]" ? ({} as Element) : null),
    } as unknown as Element;
    const activeTarget = {
      closest: () => null,
    } as unknown as Element;

    expect(isTargetBlockedByInert(inertTarget)).toBe(true);
    expect(isTargetBlockedByInert(activeTarget)).toBe(false);
    expect(isTargetBlockedByInert(null)).toBe(false);
  });
});
