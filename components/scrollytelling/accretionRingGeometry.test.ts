import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import * as THREE from "three";
import { FontLoader } from "three/examples/jsm/loaders/FontLoader.js";
import { describe, expect, it, vi } from "vitest";
import {
  DEFAULT_RING_CURVE_SEGMENTS,
  RINGS,
  buildMergedRingGeometries,
  disposeGlyphCache,
  type RingGlyphPrototype,
} from "./accretionRingGeometry";

const fontJson = JSON.parse(
  readFileSync(resolve(process.cwd(), "public/fonts/helvetiker_bold.typeface.json"), "utf8")
);
const font = new FontLoader().parse(fontJson);

function makeGlyphPrototype(char: string): RingGlyphPrototype {
  const shapes = font.generateShapes(char, 1);
  const geo = new THREE.ShapeGeometry(shapes, DEFAULT_RING_CURVE_SEGMENTS);
  geo.center();
  const posAttr = geo.getAttribute("position");
  const positions = new Float32Array(posAttr.array);
  const indices = geo.index ? new Uint32Array(geo.index.array) : null;
  const vertexCount = posAttr.count;
  geo.dispose();
  return { positions, indices, vertexCount };
}

describe("accretionRingGeometry", () => {
  it("builds valid finite flat white and yellow geometries under 15k total triangles", () => {
    let totalTriangles = 0;

    for (const ring of RINGS) {
      const { whiteGeo, yellowGeo } = buildMergedRingGeometries(font, ring);
      expect(whiteGeo).not.toBeNull();
      expect(yellowGeo).not.toBeNull();

      for (const geo of [whiteGeo!, yellowGeo!]) {
        const pos = geo.getAttribute("position");
        expect(pos.count).toBeGreaterThan(0);
        let posFinite = true;
        for (let i = 0; i < pos.array.length; i++) {
          if (!Number.isFinite(pos.array[i])) {
            posFinite = false;
            break;
          }
        }
        expect(posFinite).toBe(true);

        const idx = geo.getIndex();
        expect(idx).not.toBeNull();
        let idxValid = true;
        for (let i = 0; i < idx!.count; i++) {
          const val = idx!.getX(i);
          if (!Number.isInteger(val) || val < 0 || val >= pos.count) {
            idxValid = false;
            break;
          }
        }
        expect(idxValid).toBe(true);

        totalTriangles += idx!.count / 3;
        geo.dispose();
      }
    }

    expect(DEFAULT_RING_CURVE_SEGMENTS).toBe(2);
    expect(totalTriangles).toBeLessThan(15000);
  });

  it("caches flat glyph prototypes strictly once per unique non-space character across all rings", () => {
    const uniqueChars = new Set<string>();
    for (const ring of RINGS) {
      for (const ch of ring.text) {
        if (ch !== " ") uniqueChars.add(ch);
      }
    }
    expect(uniqueChars.size).toBeLessThanOrEqual(19);

    const glyphCache = new Map<string, RingGlyphPrototype>();
    const createGlyph = vi.fn((char: string) => makeGlyphPrototype(char));

    for (const ring of RINGS) {
      const { whiteGeo, yellowGeo } = buildMergedRingGeometries(font, ring, {
        glyphCache,
        createGlyph,
      });
      whiteGeo?.dispose();
      yellowGeo?.dispose();
    }

    expect(createGlyph).toHaveBeenCalledTimes(uniqueChars.size);
    expect(glyphCache.size).toBe(uniqueChars.size);

    disposeGlyphCache(glyphCache);
    expect(glyphCache.size).toBe(0);
  });

  it("clears owned prototype cache when no external cache is passed", () => {
    const createGlyph = vi.fn((char: string) => makeGlyphPrototype(char));

    const { whiteGeo, yellowGeo } = buildMergedRingGeometries(font, RINGS[0], {
      createGlyph,
    });
    whiteGeo?.dispose();
    yellowGeo?.dispose();

    const expectedUnique = new Set([...RINGS[0].text].filter((ch) => ch !== " ")).size;
    expect(createGlyph).toHaveBeenCalledTimes(expectedUnique);
  });
});
