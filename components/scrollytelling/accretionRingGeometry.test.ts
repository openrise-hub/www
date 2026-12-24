import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import * as THREE from "three";
import { FontLoader } from "three/examples/jsm/loaders/FontLoader.js";
import { TextGeometry } from "three/examples/jsm/geometries/TextGeometry.js";
import { describe, expect, it, vi } from "vitest";
import {
  RINGS,
  buildMergedRingGeometries,
  DEFAULT_RING_CURVE_SEGMENTS,
} from "./accretionRingGeometry";

const fontJson = JSON.parse(
  readFileSync(resolve(process.cwd(), "public/fonts/helvetiker_bold.typeface.json"), "utf8")
);
const font = new FontLoader().parse(fontJson);

describe("accretionRingGeometry", () => {
  it("builds valid finite white and yellow geometries under 75k total triangles", () => {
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
        const normal = geo.getAttribute("normal");
        expect(normal.count).toBe(pos.count);
        let normalFinite = true;
        for (let i = 0; i < normal.array.length; i++) {
          if (!Number.isFinite(normal.array[i])) {
            normalFinite = false;
            break;
          }
        }
        expect(normalFinite).toBe(true);
        const triCount = geo.index ? geo.index.count / 3 : pos.count / 3;
        totalTriangles += triCount;
        geo.dispose();
      }
    }

    expect(DEFAULT_RING_CURVE_SEGMENTS).toBe(3);
    expect(totalTriangles).toBeLessThan(75000);
  });

  it("caches glyphs strictly once per unique non-space character across all rings", () => {
    const uniqueChars = new Set<string>();
    for (const ring of RINGS) {
      for (const ch of ring.text) {
        if (ch !== " ") uniqueChars.add(ch);
      }
    }
    expect(uniqueChars.size).toBeLessThanOrEqual(19);

    const createdGeos: THREE.BufferGeometry[] = [];
    const clonedGeos: THREE.BufferGeometry[] = [];
    const glyphCache = new Map<string, THREE.BufferGeometry>();

    const createGlyph = vi.fn((char: string) => {
      const geo = new TextGeometry(char, {
        font,
        size: 1,
        depth: 1,
        curveSegments: DEFAULT_RING_CURVE_SEGMENTS,
        bevelEnabled: false,
      });
      geo.center();
      const origDispose = geo.dispose.bind(geo);
      geo.dispose = vi.fn(() => {
        origDispose();
      });
      const origClone = geo.clone.bind(geo);
      geo.clone = () => {
        const cloned = origClone();
        const origCloneDispose = cloned.dispose.bind(cloned);
        cloned.dispose = vi.fn(() => {
          origCloneDispose();
        });
        clonedGeos.push(cloned);
        return cloned;
      };
      createdGeos.push(geo);
      return geo;
    });

    for (const ring of RINGS) {
      const { whiteGeo, yellowGeo } = buildMergedRingGeometries(font, ring, {
        glyphCache,
        createGlyph,
      });
      whiteGeo?.dispose();
      yellowGeo?.dispose();
    }

    expect(createGlyph).toHaveBeenCalledTimes(uniqueChars.size);
    expect(clonedGeos.length).toBeGreaterThan(uniqueChars.size);

    for (const clone of clonedGeos) {
      expect(clone.dispose).toHaveBeenCalledTimes(1);
    }

    for (const proto of glyphCache.values()) {
      proto.dispose();
    }
    for (const geo of createdGeos) {
      expect(geo.dispose).toHaveBeenCalledTimes(1);
    }
  });

  it("disposes owned prototype geometries when no external cache is passed", () => {
    const createdGeos: THREE.BufferGeometry[] = [];
    const createGlyph = vi.fn((char: string) => {
      const geo = new TextGeometry(char, {
        font,
        size: 1,
        depth: 1,
        curveSegments: DEFAULT_RING_CURVE_SEGMENTS,
        bevelEnabled: false,
      });
      geo.center();
      const origDispose = geo.dispose.bind(geo);
      geo.dispose = vi.fn(() => {
        origDispose();
      });
      createdGeos.push(geo);
      return geo;
    });

    const { whiteGeo, yellowGeo } = buildMergedRingGeometries(font, RINGS[0], {
      createGlyph,
    });
    whiteGeo?.dispose();
    yellowGeo?.dispose();

    const expectedUnique = new Set([...RINGS[0].text].filter((ch) => ch !== " ")).size;
    expect(createGlyph).toHaveBeenCalledTimes(expectedUnique);
    for (const geo of createdGeos) {
      expect(geo.dispose).toHaveBeenCalledTimes(1);
    }
  });
});
