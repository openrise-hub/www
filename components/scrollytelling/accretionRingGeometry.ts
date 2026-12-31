import * as THREE from "three";
import { Font } from "three/examples/jsm/loaders/FontLoader.js";

export interface RingData {
  text: string;
  radius: number;
  fontSize: number;
  depth: number;
  speed: number;
  direction: number;
}

export interface RingGlyphPrototype {
  positions: Float32Array;
  indices: Uint32Array | null;
  vertexCount: number;
}

export const DEFAULT_RING_CURVE_SEGMENTS = 2;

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
  glyphCache?: Map<string, RingGlyphPrototype>;
  createGlyph?: (char: string) => RingGlyphPrototype;
}

interface PlacedGlyph {
  proto: RingGlyphPrototype;
  angle: number;
}

export function disposeGlyphCache(cache: Map<string, RingGlyphPrototype>): void {
  cache.clear();
}

function buildRingColorGeometry(
  items: PlacedGlyph[],
  totalVertices: number,
  totalIndices: number,
  fontSize: number,
  radius: number
): THREE.BufferGeometry | null {
  if (items.length === 0 || totalVertices === 0 || totalIndices === 0) {
    return null;
  }

  const positions = new Float32Array(totalVertices * 3);
  const indices =
    totalVertices <= 65535
      ? new Uint16Array(totalIndices)
      : new Uint32Array(totalIndices);

  let vertexOffset = 0;
  let indexOffset = 0;

  for (let i = 0; i < items.length; i++) {
    const { proto, angle } = items[i];
    const rotation = angle + Math.PI / 2;
    const cosR = Math.cos(rotation) * fontSize;
    const sinR = Math.sin(rotation) * fontSize;
    const tx = Math.cos(angle) * radius;
    const ty = Math.sin(angle) * radius;
    const src = proto.positions;
    const vc = proto.vertexCount;

    for (let v = 0; v < vc; v++) {
      const srcIdx = v * 3;
      const sx = src[srcIdx];
      const sy = src[srcIdx + 1];
      const dstIdx = (vertexOffset + v) * 3;
      positions[dstIdx] = sx * cosR - sy * sinR + tx;
      positions[dstIdx + 1] = sx * sinR + sy * cosR + ty;
      positions[dstIdx + 2] = 0;
    }

    if (proto.indices) {
      const protoIndices = proto.indices;
      for (let k = 0; k < protoIndices.length; k++) {
        indices[indexOffset++] = protoIndices[k] + vertexOffset;
      }
    } else {
      for (let v = 0; v < vc; v++) {
        indices[indexOffset++] = vertexOffset + v;
      }
    }

    vertexOffset += vc;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setIndex(new THREE.BufferAttribute(indices, 1));
  return geometry;
}

export function buildMergedRingGeometries(
  font: Font,
  data: RingData,
  options: BuildRingOptions = {}
): { whiteGeo: THREE.BufferGeometry | null; yellowGeo: THREE.BufferGeometry | null } {
  const { text, radius, fontSize } = data;
  const curveSegments = options.curveSegments ?? DEFAULT_RING_CURVE_SEGMENTS;
  const ownsCache = !options.glyphCache;
  const glyphCache = options.glyphCache ?? new Map<string, RingGlyphPrototype>();
  const createGlyph =
    options.createGlyph ??
    ((char: string): RingGlyphPrototype => {
      const shapes = font.generateShapes(char, 1);
      const protoGeo = new THREE.ShapeGeometry(shapes, curveSegments);
      protoGeo.center();
      const posAttr = protoGeo.getAttribute("position");
      const positions = new Float32Array(posAttr.array);
      const indices = protoGeo.index ? new Uint32Array(protoGeo.index.array) : null;
      const vertexCount = posAttr.count;
      protoGeo.dispose();
      return { positions, indices, vertexCount };
    });

  const fullText = `${text.trim()} `;
  const circumference = 2 * Math.PI * radius;
  const charWidth = fontSize * 0.84;
  const totalChars = Math.floor(circumference / charWidth);
  const repeats = Math.max(1, Math.floor(totalChars / fullText.length));
  const totalCount = repeats * fullText.length;

  const whiteItems: PlacedGlyph[] = [];
  const yellowItems: PlacedGlyph[] = [];
  let whiteVertices = 0;
  let whiteIndices = 0;
  let yellowVertices = 0;
  let yellowIndices = 0;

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
    const idxCount = proto.indices ? proto.indices.length : proto.vertexCount;

    if (isYellow) {
      yellowItems.push({ proto, angle });
      yellowVertices += proto.vertexCount;
      yellowIndices += idxCount;
    } else {
      whiteItems.push({ proto, angle });
      whiteVertices += proto.vertexCount;
      whiteIndices += idxCount;
    }
  }

  const whiteGeo = buildRingColorGeometry(
    whiteItems,
    whiteVertices,
    whiteIndices,
    fontSize,
    radius
  );
  const yellowGeo = buildRingColorGeometry(
    yellowItems,
    yellowVertices,
    yellowIndices,
    fontSize,
    radius
  );

  if (ownsCache) {
    disposeGlyphCache(glyphCache);
  }

  return { whiteGeo, yellowGeo };
}
