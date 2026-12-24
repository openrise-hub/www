import { afterEach, describe, expect, it, vi } from "vitest";
import {
  computeCanvasFrameloop,
  getWebGLViewportSnapshot,
  resetWebGLViewportForTest,
  setTabHidden,
  setViewVisible,
  subscribeWebGLViewport,
} from "./webglViewport";

describe("webglViewport", () => {
  afterEach(() => {
    resetWebGLViewportForTest();
  });

  it("computes demand when ready and reducedMotion, tabHidden, or both views are offscreen", () => {
    expect(
      computeCanvasFrameloop({
        singularity: true,
        contact: false,
        tabHidden: false,
        reducedMotion: true,
        ready: true,
      })
    ).toBe("demand");

    expect(
      computeCanvasFrameloop({
        singularity: true,
        contact: false,
        tabHidden: true,
        reducedMotion: false,
        ready: true,
      })
    ).toBe("demand");

    expect(
      computeCanvasFrameloop({
        singularity: false,
        contact: false,
        tabHidden: false,
        reducedMotion: false,
        ready: true,
      })
    ).toBe("demand");
  });

  it("computes always while booting or when any view is visible without reduced motion or hidden tab", () => {
    expect(
      computeCanvasFrameloop({
        singularity: false,
        contact: false,
        tabHidden: true,
        reducedMotion: true,
        ready: false,
      })
    ).toBe("always");

    expect(
      computeCanvasFrameloop({
        singularity: true,
        contact: false,
        tabHidden: false,
        reducedMotion: false,
        ready: true,
      })
    ).toBe("always");

    expect(
      computeCanvasFrameloop({
        singularity: false,
        contact: true,
        tabHidden: false,
        reducedMotion: false,
        ready: true,
      })
    ).toBe("always");
  });

  it("tracks default visibility and notifies subscribers only on actual state changes", () => {
    expect(getWebGLViewportSnapshot()).toEqual({
      singularity: true,
      contact: false,
      tabHidden: false,
    });

    const listener = vi.fn();
    const unsubscribe = subscribeWebGLViewport(listener);

    setViewVisible("singularity", true);
    setViewVisible("contact", false);
    setTabHidden(false);
    expect(listener).not.toHaveBeenCalled();

    setViewVisible("singularity", false);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(getWebGLViewportSnapshot().singularity).toBe(false);

    setViewVisible("contact", true);
    expect(listener).toHaveBeenCalledTimes(2);
    expect(getWebGLViewportSnapshot().contact).toBe(true);

    setTabHidden(true);
    expect(listener).toHaveBeenCalledTimes(3);
    expect(getWebGLViewportSnapshot().tabHidden).toBe(true);

    unsubscribe();
    setTabHidden(false);
    expect(listener).toHaveBeenCalledTimes(3);
  });
});
