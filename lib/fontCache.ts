import { Font, FontLoader } from "three/examples/jsm/loaders/FontLoader.js";

let cachedFontPromise: Promise<Font> | null = null;

export function loadHelvetikerFont(): Promise<Font> {
  if (cachedFontPromise) {
    return cachedFontPromise;
  }

  cachedFontPromise = new Promise<Font>((resolve, reject) => {
    const loader = new FontLoader();
    loader.load(
      "/fonts/helvetiker_bold.typeface.json",
      (font) => resolve(font),
      undefined,
      (error) => {
        cachedFontPromise = null;
        reject(error);
      }
    );
  });

  return cachedFontPromise;
}

export function prefetchHelvetikerFont(): void {
  if (typeof window === "undefined") return;
  loadHelvetikerFont().catch(() => {});
}
