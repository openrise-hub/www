'use client';

import { useSyncExternalStore } from "react";

export type ReadinessStageLabel =
  | "LOADING"
  | "SCENE"
  | "LOGO"
  | "RINGS"
  | "HEADLINE"
  | "READY";

export interface SceneReadinessSnapshot {
  ready: boolean;
  assetsLoaded: boolean;
  progress: number;
  webglUnavailable: boolean;
  stageLabel: ReadinessStageLabel;
}

interface ReadinessFlags {
  canvasReady: boolean;
  logoReady: boolean;
  ringsReady: boolean;
  headlineReady: boolean;
  firstFrameReady: boolean;
  webglUnavailable: boolean;
  fallbackReady: boolean;
}

const INITIAL_FLAGS: ReadinessFlags = {
  canvasReady: false,
  logoReady: false,
  ringsReady: false,
  headlineReady: false,
  firstFrameReady: false,
  webglUnavailable: false,
  fallbackReady: false,
};

const SSR_SNAPSHOT: SceneReadinessSnapshot = {
  ready: false,
  assetsLoaded: false,
  progress: 12,
  webglUnavailable: false,
  stageLabel: "LOADING",
};

let flags: ReadinessFlags = { ...INITIAL_FLAGS };
let snapshot: SceneReadinessSnapshot = SSR_SNAPSHOT;
const listeners = new Set<() => void>();

function computeSnapshot(state: ReadinessFlags): SceneReadinessSnapshot {
  if (state.webglUnavailable || state.fallbackReady) {
    return {
      ready: true,
      assetsLoaded: true,
      progress: 100,
      webglUnavailable: state.webglUnavailable,
      stageLabel: "READY",
    };
  }

  const assetsLoaded =
    state.canvasReady &&
    state.logoReady &&
    state.ringsReady &&
    state.headlineReady;

  if (assetsLoaded && state.firstFrameReady) {
    return {
      ready: true,
      assetsLoaded: true,
      progress: 100,
      webglUnavailable: false,
      stageLabel: "READY",
    };
  }

  let progress = 12;
  let stageLabel: ReadinessStageLabel = "LOADING";

  if (state.canvasReady) {
    progress += 18;
    stageLabel = "SCENE";
  }
  if (state.logoReady) {
    progress += 25;
    stageLabel = "LOGO";
  }
  if (state.ringsReady) {
    progress += 20;
    stageLabel = "RINGS";
  }
  if (state.headlineReady) {
    progress += 15;
    stageLabel = "HEADLINE";
  }

  return {
    ready: false,
    assetsLoaded,
    progress: Math.min(90, progress),
    webglUnavailable: false,
    stageLabel,
  };
}

function updateFlag(key: keyof ReadinessFlags, guard?: () => boolean): void {
  if (flags[key]) return;
  if (guard && !guard()) return;
  flags = { ...flags, [key]: true };
  const next = computeSnapshot(flags);
  if (
    next.ready === snapshot.ready &&
    next.assetsLoaded === snapshot.assetsLoaded &&
    next.progress === snapshot.progress &&
    next.webglUnavailable === snapshot.webglUnavailable &&
    next.stageLabel === snapshot.stageLabel
  ) {
    return;
  }
  snapshot = next;
  listeners.forEach((listener) => listener());
}

export function markCanvasReady(): void {
  updateFlag("canvasReady");
}

export function markLogoReady(): void {
  updateFlag("logoReady");
}

export function markRingsReady(): void {
  updateFlag("ringsReady");
}

export function markHeadlineReady(): void {
  updateFlag("headlineReady");
}

export function markFirstFrameReady(): void {
  updateFlag(
    "firstFrameReady",
    () => flags.canvasReady && flags.logoReady && flags.ringsReady && flags.headlineReady
  );
}

export function markWebGLUnavailable(): void {
  updateFlag("webglUnavailable");
}

export function markReadyFallback(): void {
  updateFlag("fallbackReady");
}

export function resetSceneReadiness(): void {
  flags = { ...INITIAL_FLAGS };
  snapshot = SSR_SNAPSHOT;
  listeners.forEach((listener) => listener());
}

export function getSceneReadinessSnapshot(): SceneReadinessSnapshot {
  return snapshot;
}

export function subscribeSceneReadiness(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useSceneReadiness(): SceneReadinessSnapshot {
  return useSyncExternalStore(
    subscribeSceneReadiness,
    getSceneReadinessSnapshot,
    () => SSR_SNAPSHOT
  );
}
