'use client';

import { useSyncExternalStore } from "react";

export const COMPACT_MEDIA_QUERY = "(max-width: 820px)";

export function isCompactViewport(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia(COMPACT_MEDIA_QUERY).matches;
}

function subscribeCompactViewport(onChange: () => void): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return () => {};
  }
  const media = window.matchMedia(COMPACT_MEDIA_QUERY);
  media.addEventListener("change", onChange);
  return () => {
    media.removeEventListener("change", onChange);
  };
}

export function useIsCompactViewport(): boolean {
  return useSyncExternalStore(
    subscribeCompactViewport,
    isCompactViewport,
    () => false
  );
}
