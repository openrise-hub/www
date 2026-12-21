import { describe, expect, it, vi } from "vitest";
import { emitRingSync, subscribeRingSync, type RingSyncData } from "./ringSync";

describe("ringSync", () => {
  it("delivers initial state immediately on subscribe", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeRingSync(listener);
    expect(listener).toHaveBeenCalledTimes(1);
    const payload = listener.mock.calls[0][0] as RingSyncData;
    expect(Number.isFinite(payload.cx)).toBe(true);
    expect(Number.isFinite(payload.cy)).toBe(true);
    unsubscribe();
  });

  it("broadcasts emitted coordinates to active subscribers", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeRingSync(listener);
    const next: RingSyncData = {
      cx: 640,
      cy: 360,
      rOuter: 420,
      rMiddle: 300,
      rInner: 180,
    };
    emitRingSync(next);
    expect(listener).toHaveBeenLastCalledWith(next);
    unsubscribe();
  });

  it("suppresses sub-pixel coordinate deltas below 0.5px", () => {
    const base: RingSyncData = {
      cx: 700,
      cy: 400,
      rOuter: 450,
      rMiddle: 320,
      rInner: 210,
    };
    emitRingSync(base);
    const listener = vi.fn();
    const unsubscribe = subscribeRingSync(listener);
    listener.mockClear();

    emitRingSync({ ...base, cx: base.cx + 0.2, cy: base.cy - 0.3 });
    expect(listener).not.toHaveBeenCalled();

    emitRingSync({ ...base, cx: base.cx + 0.6 });
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
  });

  it("ignores non-finite coordinates without notifying subscribers", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeRingSync(listener);
    listener.mockClear();

    emitRingSync({ cx: Number.NaN, cy: 300, rOuter: 400, rMiddle: 300, rInner: 200 });
    emitRingSync({ cx: 300, cy: Number.POSITIVE_INFINITY, rOuter: 400, rMiddle: 300, rInner: 200 });
    expect(listener).not.toHaveBeenCalled();
    unsubscribe();
  });

  it("stops notifying listeners after unsubscribe", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeRingSync(listener);
    const initialCalls = listener.mock.calls.length;
    unsubscribe();
    emitRingSync({
      cx: 500,
      cy: 400,
      rOuter: 390,
      rMiddle: 270,
      rInner: 160,
    });
    expect(listener).toHaveBeenCalledTimes(initialCalls);
  });
});
