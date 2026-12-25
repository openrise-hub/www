'use client';

import { useRef, useEffect, useState, useCallback } from "react";
import { useThree, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Font } from "three/examples/jsm/loaders/FontLoader.js";
import { TextGeometry } from "three/examples/jsm/geometries/TextGeometry.js";
import { loadHelvetikerFont } from "@/lib/fontCache";
import { usePrefersReducedMotion } from "@/lib/reducedMotion";
import {
  getSceneReadinessSnapshot,
  markFirstFrameReady,
  markHeadlineReady,
} from "@/lib/sceneReadiness";
import {
  computeDissolveOpacity,
  createDissolveMaterial,
  prepareDissolveGeometry,
  updateDissolveMesh,
  type DissolveMaterial,
} from "./heroDissolveGeometry";
import type { ScrollData } from "./LogoBlackHole";

interface AnimatedTextMesh extends THREE.Mesh<THREE.BufferGeometry, DissolveMaterial> {
  animationDuration: number;
}

function createAnimatedTextMesh(
  sourceGeometry: THREE.BufferGeometry,
  diffuseColor: string | number = 0xfcf7f8,
  flatShading = true
): AnimatedTextMesh {
  const geometry = prepareDissolveGeometry(sourceGeometry);
  const material = createDissolveMaterial(diffuseColor, flatShading);
  const mesh = new THREE.Mesh(geometry, material) as AnimatedTextMesh;
  mesh.frustumCulled = false;
  mesh.animationDuration = 1.0;
  return mesh;
}

interface Hero3DHeadlineProps {
  scrollDataRef?: React.MutableRefObject<ScrollData>;
}

export default function Hero3DHeadline({ scrollDataRef }: Hero3DHeadlineProps) {
  const groupRef = useRef<THREE.Group>(null);
  const meshesRef = useRef<AnimatedTextMesh[]>([]);
  const frameCountRef = useRef(0);
  const [font, setFont] = useState<Font | null>(null);
  const { size } = useThree();
  const reducedMotion = usePrefersReducedMotion();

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
          markHeadlineReady();
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const group = groupRef.current;
    if (!font || !group) return;

    const fontSize = 0.17;
    const depth = 0.0012;
    const textMeshes: AnimatedTextMesh[] = [];

    const line1Geo = new TextGeometry("Build Useful Tools.", {
      font,
      size: fontSize,
      depth,
      curveSegments: 8,
      bevelEnabled: false,
    });
    line1Geo.computeBoundingBox();
    const l1Min = line1Geo.boundingBox!.min;
    const l1Max = line1Geo.boundingBox!.max;
    const l1Width = l1Max.x - l1Min.x;
    line1Geo.translate(-l1Min.x - l1Width / 2, -l1Min.y, -depth / 2);

    const line1Mesh = createAnimatedTextMesh(line1Geo, 0xfcf7f8, true);
    line1Mesh.position.y = 0.13;
    textMeshes.push(line1Mesh);
    group.add(line1Mesh);

    const accentGeo = new TextGeometry("Ship", {
      font,
      size: fontSize,
      depth,
      curveSegments: 8,
      bevelEnabled: false,
    });
    accentGeo.computeBoundingBox();
    const accentMin = accentGeo.boundingBox!.min;
    const accentMax = accentGeo.boundingBox!.max;
    const accentWidth = accentMax.x - accentMin.x;

    const openSourceGeo = new TextGeometry("Open Source.", {
      font,
      size: fontSize,
      depth,
      curveSegments: 8,
      bevelEnabled: false,
    });
    openSourceGeo.computeBoundingBox();
    const osMin = openSourceGeo.boundingBox!.min;
    const osMax = openSourceGeo.boundingBox!.max;
    const osWidth = osMax.x - osMin.x;

    const spaceWidth = 0.095;
    const totalLine2Width = accentWidth + spaceWidth + osWidth;
    const startX = -totalLine2Width / 2;

    accentGeo.translate(-accentMin.x + startX, -accentMin.y, -depth / 2);
    accentGeo.computeBoundingBox();
    const accentBounds = accentGeo.boundingBox!;

    const accentMesh = createAnimatedTextMesh(accentGeo, 0xf9e900, true);
    accentMesh.position.y = -0.13;
    textMeshes.push(accentMesh);
    group.add(accentMesh);

    openSourceGeo.translate(-osMin.x + startX + accentWidth + spaceWidth, -osMin.y, -depth / 2);
    const osMesh = createAnimatedTextMesh(openSourceGeo, 0xfcf7f8, true);
    osMesh.position.y = -0.13;
    textMeshes.push(osMesh);
    group.add(osMesh);

    const p0 = new THREE.Vector3(accentBounds.min.x + 0.01, 0.008, 0.01);
    const p1 = new THREE.Vector3((accentBounds.min.x + accentBounds.max.x) * 0.5, 0.02, 0.01);
    const p2 = new THREE.Vector3(accentBounds.max.x - 0.01, 0.008, 0.01);
    const curve = new THREE.QuadraticBezierCurve3(p0, p1, p2);
    const underlineGeo = new THREE.TubeGeometry(curve, 32, 0.0042, 8, false);
    const underlineMesh = createAnimatedTextMesh(underlineGeo, 0xf9e900, false);
    underlineMesh.position.y = -0.13;
    textMeshes.push(underlineMesh);
    group.add(underlineMesh);

    meshesRef.current = textMeshes;
    markHeadlineReady();

    return () => {
      textMeshes.forEach((mesh) => {
        group.remove(mesh);
        mesh.geometry.dispose();
        mesh.material.dispose();
      });
      meshesRef.current = [];
    };
  }, [font]);

  const syncWithSlot = useCallback(() => {
    const group = groupRef.current;
    if (!group || size.height <= 0) return;

    const slotEl = document.getElementById("hero-3d-slot");
    const dist = 4.5;
    const frustumH = 2 * Math.tan(((35 * Math.PI) / 180) / 2) * dist;
    const frustumW = frustumH * (size.width / size.height);

    let posY = 0.02;
    const targetWidth3D = frustumW * (size.width < 768 ? 0.88 : 0.62);
    const scaleByWidth = targetWidth3D / 2.5;
    let finalScale = scaleByWidth;

    if (slotEl) {
      const rect = slotEl.getBoundingClientRect();
      const viewportH = window.innerHeight || size.height;
      const screenCenterY = viewportH / 2;
      const slotCenterY = rect.top + rect.height / 2;
      const offsetPixelsY = -(slotCenterY - screenCenterY);
      posY = (offsetPixelsY / viewportH) * frustumH;

      const slotH3D = (rect.height / viewportH) * frustumH;
      const scaleByHeight = (slotH3D * 0.78) / 0.42;
      finalScale = Math.min(scaleByWidth, scaleByHeight);
    }

    group.position.set(0, posY - 0.056 * finalScale, 0.5);
    group.scale.setScalar(finalScale);
  }, [size]);

  useEffect(() => {
    syncWithSlot();

    const slotEl = document.getElementById("hero-3d-slot");
    const observer =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(syncWithSlot) : null;
    if (observer && slotEl) {
      observer.observe(slotEl);
    }

    window.addEventListener("resize", syncWithSlot, { passive: true });
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", syncWithSlot);
    };
  }, [syncWithSlot, font]);

  useFrame(() => {
    const meshes = meshesRef.current;
    if (meshes.length === 0) return;

    const snap = getSceneReadinessSnapshot();
    if (!snap.ready && snap.assetsLoaded) {
      frameCountRef.current += 1;
      if (frameCountRef.current >= 2) {
        markFirstFrameReady();
      }
    }

    const rawDissolve = scrollDataRef?.current?.heroDissolve ?? 0;
    const dissolve = Number.isFinite(rawDissolve)
      ? Math.min(1, Math.max(0, rawDissolve))
      : 0;

    if (groupRef.current) {
      groupRef.current.visible = dissolve < 1.0;
    }

    if (dissolve < 1.0) {
      const opacity = reducedMotion
        ? Math.max(0, 1 - dissolve * 1.4)
        : computeDissolveOpacity(dissolve);
      const shaderProgress = reducedMotion ? 0 : dissolve;

      for (const mesh of meshes) {
        updateDissolveMesh(mesh, mesh.animationDuration, shaderProgress, opacity);
      }
    }
  });

  return <group ref={groupRef} position={[0, 0.05, 0.5]} />;
}
