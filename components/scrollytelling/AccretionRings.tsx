'use client';

import { useCallback, useEffect, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Font } from "three/examples/jsm/loaders/FontLoader.js";
import { loadHelvetikerFont } from "@/lib/fontCache";
import { usePrefersReducedMotion } from "@/lib/reducedMotion";
import { markRingsReady } from "@/lib/sceneReadiness";
import {
  RINGS,
  buildMergedRingGeometries,
  disposeGlyphCache,
  type RingData,
} from "./accretionRingGeometry";
import type { ScrollData } from "./LogoBlackHole";

function SingleRing({
  font,
  data,
  glyphCacheRef,
  scrollDataRef,
  reducedMotion,
  onReady,
}: {
  font: Font;
  data: RingData;
  glyphCacheRef: React.MutableRefObject<Map<string, THREE.BufferGeometry>>;
  scrollDataRef?: React.MutableRefObject<ScrollData>;
  reducedMotion: boolean;
  onReady: (radius: number) => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const whiteMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const yellowMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const lastFactorRef = useRef(-1);

  useEffect(() => {
    const group = groupRef.current;
    if (!group) return;

    const { whiteGeo, yellowGeo } = buildMergedRingGeometries(font, data, {
      glyphCache: glyphCacheRef.current,
    });

    const createdMeshes: THREE.Mesh[] = [];
    const createdMats: THREE.MeshStandardMaterial[] = [];

    if (whiteGeo) {
      const whiteMat = new THREE.MeshStandardMaterial({
        color: "#fcf7f8",
        metalness: 0.75,
        roughness: 0.25,
        emissive: "#fcf7f8",
        emissiveIntensity: 0.07,
        transparent: true,
        opacity: 0.3,
      });
      whiteMatRef.current = whiteMat;
      createdMats.push(whiteMat);
      const mesh = new THREE.Mesh(whiteGeo, whiteMat);
      createdMeshes.push(mesh);
      group.add(mesh);
    }

    if (yellowGeo) {
      const yellowMat = new THREE.MeshStandardMaterial({
        color: "#f9e900",
        metalness: 0.75,
        roughness: 0.25,
        emissive: "#f9e900",
        emissiveIntensity: 0.11,
        transparent: true,
        opacity: 0.32,
      });
      yellowMatRef.current = yellowMat;
      createdMats.push(yellowMat);
      const mesh = new THREE.Mesh(yellowGeo, yellowMat);
      createdMeshes.push(mesh);
      group.add(mesh);
    }

    lastFactorRef.current = -1;
    onReady(data.radius);

    return () => {
      createdMeshes.forEach((mesh) => {
        group.remove(mesh);
      });
      whiteGeo?.dispose();
      yellowGeo?.dispose();
      createdMats.forEach((mat) => mat.dispose());
      whiteMatRef.current = null;
      yellowMatRef.current = null;
      lastFactorRef.current = -1;
    };
  }, [font, data, glyphCacheRef, onReady]);

  useFrame((state) => {
    if (!groupRef.current) return;
    if (reducedMotion) {
      groupRef.current.rotation.z = 0;
    } else {
      const t = state.clock.getElapsedTime();
      groupRef.current.rotation.z = t * 0.05 * data.speed * data.direction;
    }

    const dissolve = scrollDataRef?.current?.heroDissolve ?? 0;
    const stage = scrollDataRef?.current?.activeStage ?? 0;
    const factor =
      stage > 0 ? 1.0 : THREE.MathUtils.lerp(0.32, 1.0, Math.min(1, dissolve * 1.6));

    if (Math.abs(factor - lastFactorRef.current) <= 0.001) return;
    lastFactorRef.current = factor;

    if (whiteMatRef.current) {
      whiteMatRef.current.opacity = 0.92 * factor;
      whiteMatRef.current.emissiveIntensity = 0.22 * factor;
    }
    if (yellowMatRef.current) {
      yellowMatRef.current.opacity = 0.95 * factor;
      yellowMatRef.current.emissiveIntensity = 0.35 * factor;
    }
  });

  return <group ref={groupRef} />;
}

interface AccretionRingsProps {
  scrollDataRef?: React.MutableRefObject<ScrollData>;
}

export default function AccretionRings({ scrollDataRef }: AccretionRingsProps) {
  const [font, setFont] = useState<Font | null>(null);
  const readyRingsRef = useRef<Set<number>>(new Set());
  const glyphCacheRef = useRef<Map<string, THREE.BufferGeometry>>(new Map());
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const cache = glyphCacheRef.current;
    return () => {
      disposeGlyphCache(cache);
    };
  }, [font]);

  useEffect(() => {
    let cancelled = false;
    loadHelvetikerFont()
      .then((loadedFont) => {
        if (!cancelled) {
          setFont(loadedFont);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFont(null);
          markRingsReady();
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleRingReady = useCallback((radius: number) => {
    readyRingsRef.current.add(radius);
    if (readyRingsRef.current.size >= RINGS.length) {
      markRingsReady();
    }
  }, []);

  if (!font) return null;

  return (
    <group position={[0, 0, -0.05]}>
      {RINGS.map((ring) => (
        <SingleRing
          key={ring.radius}
          font={font}
          data={ring}
          glyphCacheRef={glyphCacheRef}
          scrollDataRef={scrollDataRef}
          reducedMotion={reducedMotion}
          onReady={handleRingReady}
        />
      ))}
    </group>
  );
}
