import * as THREE from "three";
import { Font } from "three/examples/jsm/loaders/FontLoader.js";
import { TextGeometry } from "three/examples/jsm/geometries/TextGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export interface RingData {
  text: string;
  radius: number;
  fontSize: number;
  depth: number;
  speed: number;
  direction: number;
}

export const DEFAULT_RING_CURVE_SEGMENTS = 3;

export const RINGS: RingData[] = [
  {
    text: "BUILD • MENTOR • SCALE • ",
    radius: 1.15,
    fontSize: 0.046,
    depth: 0.003,
    speed: 0.75,
    direction: 1,
  },
  {
    text: "OPEN SOURCE COLLECTIVE • USEFUL TOOLS • ",
    radius: 1.72,
    fontSize: 0.048,
    depth: 0.003,
    speed: 0.52,
    direction: -1,
  },
  {
    text: "OPENRISE • FROM DEVELOPERS TO EVERYONE • ",
    radius: 2.38,
    fontSize: 0.05,
    depth: 0.003,
    speed: 0.35,
    direction: 1,
  },
];

export interface BuildRingOptions {
  curveSegments?: number;
  glyphCache?: Map<string, THREE.BufferGeometry>;
  createGlyph?: (char: string) => THREE.BufferGeometry;
}

export function disposeGlyphCache(cache: Map<string, THREE.BufferGeometry>): void {
  cache.forEach((geo) => geo.dispose());
  cache.clear();
}

export function buildMergedRingGeometries(
  font: Font,
  data: RingData,
  options: BuildRingOptions = {}
): { whiteGeo: THREE.BufferGeometry | null; yellowGeo: THREE.BufferGeometry | null } {
  const { text, radius, fontSize, depth } = data;
  const curveSegments = options.curveSegments ?? DEFAULT_RING_CURVE_SEGMENTS;
  const ownsCache = !options.glyphCache;
  const glyphCache = options.glyphCache ?? new Map<string, THREE.BufferGeometry>();
  const createGlyph =
    options.createGlyph ??
    ((char: string) => {
      const proto = new TextGeometry(char, {
        font,
        size: 1,
        depth: 1,
        curveSegments,
        bevelEnabled: false,
      });
      proto.center();
      return proto;
    });

  const fullText = `${text.trim()} `;
  const circumference = 2 * Math.PI * radius;
  const charWidth = fontSize * 0.84;
  const totalChars = Math.floor(circumference / charWidth);
  const repeats = Math.max(1, Math.floor(totalChars / fullText.length));
  const totalCount = repeats * fullText.length;

  const whiteGeos: THREE.BufferGeometry[] = [];
  const yellowGeos: THREE.BufferGeometry[] = [];

  for (let i = 0; i < totalCount; i++) {
    const char = fullText[i % fullText.length];
    if (char === " ") continue;

    let proto = glyphCache.get(char);
    if (!proto) {
      proto = createGlyph(char);
      glyphCache.set(char, proto);
    }

    const angle = (i / totalCount) * Math.PI * 2;
    const repeatIdx = Math.floor(i / fullText.length);
    const isYellow = repeatIdx % 2 === 1;

    const charGeo = proto.clone();
    charGeo.scale(fontSize, fontSize, depth);
    charGeo.rotateZ(angle + Math.PI / 2);
    charGeo.translate(Math.cos(angle) * radius, Math.sin(angle) * radius, 0);

    if (isYellow) {
      yellowGeos.push(charGeo);
    } else {
      whiteGeos.push(charGeo);
    }
  }

  const whiteGeo = whiteGeos.length > 0 ? mergeGeometries(whiteGeos) : null;
  const yellowGeo = yellowGeos.length > 0 ? mergeGeometries(yellowGeos) : null;

  whiteGeos.forEach((geo) => geo.dispose());
  yellowGeos.forEach((geo) => geo.dispose());

  if (ownsCache) {
    disposeGlyphCache(glyphCache);
  }

  return { whiteGeo, yellowGeo };
}
