import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { describe, expect, it } from "vitest";
import { RINGS } from "@/components/scrollytelling/accretionRingGeometry";

const HEADLINE_TEXT = "Build Useful Tools.Ship Open Source.";
const ORIGINAL_MIN = [2.864111266250625, -42.66664888671875, 0.0002] as const;
const ORIGINAL_MAX = [39.802101445312516, 0, 6.6603] as const;

function parseGlbJson(buf: Buffer): Record<string, unknown> {
  expect(buf.readUInt32LE(0)).toBe(0x46546c67);
  expect(buf.readUInt32LE(4)).toBe(2);
  expect(buf.readUInt32LE(8)).toBe(buf.length);
  const jsonChunkLen = buf.readUInt32LE(12);
  expect(buf.readUInt32LE(16)).toBe(0x4e4f534a);
  return JSON.parse(buf.subarray(20, 20 + jsonChunkLen).toString("utf8")) as Record<
    string,
    unknown
  >;
}

describe("3D assets", () => {
  it("subsets helvetiker_bold.typeface.json under 25 KB while keeping every required glyph", () => {
    const fontPath = resolve(process.cwd(), "public/fonts/helvetiker_bold.typeface.json");
    const raw = readFileSync(fontPath);
    expect(raw.byteLength).toBeLessThan(25 * 1024);

    const parsed = JSON.parse(raw.toString("utf8")) as {
      glyphs: Record<string, unknown>;
      familyName: string;
      resolution: number;
      boundingBox: unknown;
    };
    expect(parsed.familyName).toBeTruthy();
    expect(parsed.resolution).toBeGreaterThan(0);
    expect(parsed.boundingBox).toBeTruthy();

    const requiredChars = new Set<string>([" "]);
    for (const ring of RINGS) {
      for (const ch of ring.text) requiredChars.add(ch);
    }
    for (const ch of HEADLINE_TEXT) requiredChars.add(ch);

    for (const ch of requiredChars) {
      expect(parsed.glyphs[ch], `missing glyph "${ch}"`).toBeDefined();
    }
  });

  it("repacks WhiteLogo3DThick.glb under 112 KB without extras, lights, or uint32 indices while preserving bounds", async () => {
    const glbPath = resolve(process.cwd(), "public/WhiteLogo3DThick.glb");
    const buf = readFileSync(glbPath);
    expect(buf.byteLength).toBeLessThan(112 * 1024);

    const json = parseGlbJson(buf);
    expect(JSON.stringify(json)).not.toContain('"extras"');
    expect(json.extensionsUsed).toBeUndefined();
    expect(json.extensions).toBeUndefined();

    const accessors = json.accessors as Array<{ componentType: number; type: string }>;
    const meshesJson = json.meshes as Array<{
      primitives: Array<{ attributes: Record<string, number>; indices: number }>;
    }>;
    expect(meshesJson.length).toBe(2);
    for (const mesh of meshesJson) {
      for (const prim of mesh.primitives) {
        expect(prim.attributes.TEXCOORD_0).toBeUndefined();
        expect(accessors[prim.indices].componentType).toBe(5123);
      }
    }

    const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    const gltf = await new Promise<{ scene: THREE.Group }>((resolvePromise, rejectPromise) => {
      new GLTFLoader().parse(ab, "", resolvePromise, rejectPromise);
    });

    gltf.scene.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(gltf.scene);
    const min = box.min.toArray();
    const max = box.max.toArray();
    for (let i = 0; i < 3; i++) {
      expect(Math.abs(min[i] - ORIGINAL_MIN[i])).toBeLessThan(1e-4);
      expect(Math.abs(max[i] - ORIGINAL_MAX[i])).toBeLessThan(1e-4);
    }

    const triCounts: number[] = [];
    gltf.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        const pos = mesh.geometry.getAttribute("position");
        const tris = mesh.geometry.index ? mesh.geometry.index.count / 3 : pos.count / 3;
        triCounts.push(tris);
      }
    });
    expect(triCounts).toEqual([3004, 552]);
  });

  it("ships branded Openrise favicon and app icons instead of the starter triangle", () => {
    const ico = readFileSync(resolve(process.cwd(), "app/favicon.ico"));
    expect(ico.readUInt16LE(0)).toBe(0);
    expect(ico.readUInt16LE(2)).toBe(1);
    expect(ico.readUInt16LE(4)).toBeGreaterThanOrEqual(3);
    const md5 = createHash("md5").update(ico).digest("hex");
    expect(md5).not.toBe("c30c7d42707a47a3f4591831641e50dc");

    const pngMagic = "89504e470d0a1a0a";
    for (const relPath of ["app/icon.png", "app/apple-icon.png"]) {
      const png = readFileSync(resolve(process.cwd(), relPath));
      expect(png.subarray(0, 8).toString("hex"), relPath).toBe(pngMagic);
    }
  });
});
