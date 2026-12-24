'use client';

import { useSyncExternalStore } from "react";

export type WebGLViewKey = "singularity" | "contact";
export type CanvasFrameloop = "always" | "demand";

export interface WebGLViewportState {
  singularity: boolean;
  contact: boolean;
  tabHidden: boolean;
}

const INITIAL_STATE: WebGLViewportState = {
  singularity: true,
  contact: false,
  tabHidden: false,
};

let state: WebGLViewportState = { ...INITIAL_STATE };
const listeners = new Set<() => void>();
let visibilityBound = false;

function emit(): void {
  listeners.forEach((listener) => listener());
}

function handleVisibilityChange(): void {
  if (typeof document === "undefined") return;
  setTabHidden(document.hidden);
}

export function setViewVisible(key: WebGLViewKey, visible: boolean): void {
  if (state[key] === visible) return;
  state = { ...state, [key]: visible };
  emit();
}

export function setTabHidden(hidden: boolean): void {
  if (state.tabHidden === hidden) return;
  state = { ...state, tabHidden: hidden };
  emit();
}

export function computeCanvasFrameloop(
  input: WebGLViewportState & { reducedMotion: boolean; ready: boolean }
): CanvasFrameloop {
  if (!input.ready) return "always";
  if (input.reducedMotion || input.tabHidden) return "demand";
  if (!input.singularity && !input.contact) return "demand";
  return "always";
}

export function getWebGLViewportSnapshot(): WebGLViewportState {
  return state;
}

export function subscribeWebGLViewport(listener: () => void): () => void {
  listeners.add(listener);
  if (typeof document !== "undefined" && !visibilityBound) {
    visibilityBound = true;
    state = { ...state, tabHidden: document.hidden };
    document.addEventListener("visibilitychange", handleVisibilityChange);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && visibilityBound && typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      visibilityBound = false;
    }
  };
}

export function useCanvasFrameloop(
  reducedMotion: boolean,
  ready: boolean
): CanvasFrameloop {
  const viewport = useSyncExternalStore(
    subscribeWebGLViewport,
    getWebGLViewportSnapshot,
    () => INITIAL_STATE
  );
  return computeCanvasFrameloop({
    ...viewport,
    reducedMotion,
    ready,
  });
}

export function resetWebGLViewportForTest(): void {
  state = { ...INITIAL_STATE };
  if (visibilityBound && typeof document !== "undefined") {
    document.removeEventListener("visibilitychange", handleVisibilityChange);
    visibilityBound = false;
  }
  listeners.clear();
}
