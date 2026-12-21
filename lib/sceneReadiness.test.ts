import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  getSceneReadinessSnapshot,
  markCanvasReady,
  markFirstFrameReady,
  markHeadlineReady,
  markLogoReady,
  markReadyFallback,
  markRingsReady,
  markWebGLUnavailable,
  resetSceneReadiness,
  subscribeSceneReadiness,
} from "./sceneReadiness";

describe("sceneReadiness", () => {
  beforeEach(() => {
    resetSceneReadiness();
  });

  it("starts in loading state at 12% boot progress", () => {
    const snap = getSceneReadinessSnapshot();
    expect(snap.ready).toBe(false);
    expect(snap.assetsLoaded).toBe(false);
    expect(snap.progress).toBe(12);
    expect(snap.webglUnavailable).toBe(false);
    expect(snap.stageLabel).toBe("LOADING");
  });

  it("advances monotonically through milestones and completes after first frame", () => {
    const seen: number[] = [];
    const unsubscribe = subscribeSceneReadiness(() => {
      seen.push(getSceneReadinessSnapshot().progress);
    });

    markCanvasReady();
    expect(getSceneReadinessSnapshot().progress).toBe(30);
    expect(getSceneReadinessSnapshot().stageLabel).toBe("SCENE");

    markLogoReady();
    expect(getSceneReadinessSnapshot().progress).toBe(55);
    expect(getSceneReadinessSnapshot().stageLabel).toBe("LOGO");

    markRingsReady();
    expect(getSceneReadinessSnapshot().progress).toBe(75);
    expect(getSceneReadinessSnapshot().stageLabel).toBe("RINGS");

    markHeadlineReady();
    expect(getSceneReadinessSnapshot().progress).toBe(90);
    expect(getSceneReadinessSnapshot().assetsLoaded).toBe(true);
    expect(getSceneReadinessSnapshot().ready).toBe(false);
    expect(getSceneReadinessSnapshot().stageLabel).toBe("HEADLINE");

    markFirstFrameReady();
    expect(getSceneReadinessSnapshot().progress).toBe(100);
    expect(getSceneReadinessSnapshot().ready).toBe(true);
    expect(getSceneReadinessSnapshot().stageLabel).toBe("READY");

    for (let i = 1; i < seen.length; i++) {
      expect(seen[i]).toBeGreaterThan(seen[i - 1]);
    }
    unsubscribe();
  });

  it("ignores duplicate calls without notifying subscribers", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeSceneReadiness(listener);

    markCanvasReady();
    markCanvasReady();
    markLogoReady();
    markLogoReady();

    expect(listener).toHaveBeenCalledTimes(2);
    unsubscribe();
  });

  it("does not complete on first frame before all required assets finish", () => {
    markCanvasReady();
    markFirstFrameReady();
    expect(getSceneReadinessSnapshot().ready).toBe(false);
    expect(getSceneReadinessSnapshot().progress).toBe(30);
  });

  it("completes immediately when WebGL is unavailable or failsafe triggers", () => {
    markWebGLUnavailable();
    const snap = getSceneReadinessSnapshot();
    expect(snap.ready).toBe(true);
    expect(snap.progress).toBe(100);
    expect(snap.webglUnavailable).toBe(true);

    resetSceneReadiness();
    markReadyFallback();
    const fallbackSnap = getSceneReadinessSnapshot();
    expect(fallbackSnap.ready).toBe(true);
    expect(fallbackSnap.progress).toBe(100);
    expect(fallbackSnap.stageLabel).toBe("READY");
  });
});
