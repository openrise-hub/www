'use client';

import { useRef, useEffect, useState, useCallback } from "react";
import { useThree, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Font } from "three/examples/jsm/loaders/FontLoader.js";
import { TextGeometry } from "three/examples/jsm/geometries/TextGeometry.js";
import { loadHelvetikerFont } from "@/lib/fontCache";
import { useIsCompactViewport } from "@/lib/compactViewport";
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
import {
  HERO_VERTICAL_OPTICAL_OFFSET,
  computeCompactHeadlineScrollState,
  computeHeadlineFrustum,
  computeHeadlineWorldY,
} from "./heroHeadlineLayout";
import type { ScrollData } from "./LogoBlackHole";

interface HeadlineLayoutMetrics {
  baseSlotCenterDocY: number;
  slotHeight: number;
  viewHeight: number;
  frustumH: number;
  finalScale: number;
  hasSlot: boolean;
}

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
  const lastCompactScrollRef = useRef(Number.NaN);
  const lastDesktopDissolveRef = useRef(Number.NaN);
  const layoutRef = useRef<HeadlineLayoutMetrics>({
    baseSlotCenterDocY: 0,
    slotHeight: 0,
    viewHeight: 1,
    frustumH: 1,
    finalScale: 1,
    hasSlot: false,
  });
  const [font, setFont] = useState<Font | null>(null);
  const { size } = useThree();
  const isCompact = useIsCompactViewport();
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
      curveSegments: 4,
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
      curveSegments: 4,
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
      curveSegments: 4,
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
    lastCompactScrollRef.current = Number.NaN;
    lastDesktopDissolveRef.current = Number.NaN;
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

    lastCompactScrollRef.current = Number.NaN;
    lastDesktopDissolveRef.current = Number.NaN;

    const slotEl = document.getElementById("hero-3d-slot");
    const { frustumW, frustumH } = computeHeadlineFrustum(size.width, size.height);
    const viewHeight = size.height;

    const targetWidth3D = frustumW * (size.width < 768 ? 0.88 : 0.62);
    const scaleByWidth = targetWidth3D / 2.5;
    let finalScale = scaleByWidth;

    if (slotEl) {
      const rect = slotEl.getBoundingClientRect();
      const slotH3D = (rect.height / viewHeight) * frustumH;
      const scaleByHeight = (slotH3D * 0.78) / 0.42;
      finalScale = Math.min(scaleByWidth, scaleByHeight);

      const canvasLayerEl = slotEl
        .closest(".sing-sticky-frame")
        ?.querySelector(".sing-canvas-layer");
      const canvasTop = canvasLayerEl ? canvasLayerEl.getBoundingClientRect().top : 0;
      const baseSlotCenterDocY = rect.top + window.scrollY + rect.height / 2;

      layoutRef.current = {
        baseSlotCenterDocY,
        slotHeight: rect.height,
        viewHeight,
        frustumH,
        finalScale,
        hasSlot: true,
      };

      if (isCompact) {
        const compactState = computeCompactHeadlineScrollState({
          baseSlotCenterDocY,
          slotHeight: rect.height,
          scrollY: window.scrollY,
          viewHeight,
          frustumH,
          scale: finalScale,
        });
        group.position.set(0, compactState.posY, 0.5);
        group.scale.setScalar(finalScale);
        group.visible = compactState.visible;
      } else {
        const slotCenterY = rect.top - canvasTop + rect.height / 2;
        const posY = computeHeadlineWorldY(slotCenterY, viewHeight, frustumH, finalScale);
        group.position.set(0, posY, 0.5);
        group.scale.setScalar(finalScale);
      }
      return;
    }

    layoutRef.current = {
      baseSlotCenterDocY: 0,
      slotHeight: 0,
      viewHeight,
      frustumH,
      finalScale,
      hasSlot: false,
    };
    group.position.set(0, 0.02 - HERO_VERTICAL_OPTICAL_OFFSET * finalScale, 0.5);
    group.scale.setScalar(finalScale);
  }, [size, isCompact]);

  useEffect(() => {
    syncWithSlot();

    const slotEl = document.getElementById("hero-3d-slot");
    const observer =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(syncWithSlot) : null;
    if (observer && slotEl) {
      observer.observe(slotEl);
      if (slotEl.parentElement) {
        observer.observe(slotEl.parentElement);
      }
    }

    let cancelled = false;
    if (typeof document !== "undefined" && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) {
          syncWithSlot();
        }
      });
    }

    window.addEventListener("resize", syncWithSlot, { passive: true });
    return () => {
      cancelled = true;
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

    if (isCompact) {
      const group = groupRef.current;
      const layout = layoutRef.current;
      if (layout.hasSlot) {
        const scrollY = window.scrollY;
        if (scrollY === lastCompactScrollRef.current) return;
        lastCompactScrollRef.current = scrollY;
        lastDesktopDissolveRef.current = Number.NaN;

        const compactState = computeCompactHeadlineScrollState({
          baseSlotCenterDocY: layout.baseSlotCenterDocY,
          slotHeight: layout.slotHeight,
          scrollY,
          viewHeight: layout.viewHeight,
          frustumH: layout.frustumH,
          scale: layout.finalScale,
        });
        if (group) {
          group.position.y = compactState.posY;
          group.visible = compactState.visible;
        }
        if (compactState.visible) {
          for (const mesh of meshes) {
            updateDissolveMesh(mesh, mesh.animationDuration, 0, compactState.opacity);
          }
        }
      } else {
        if (lastCompactScrollRef.current === -1) return;
        lastCompactScrollRef.current = -1;
        lastDesktopDissolveRef.current = Number.NaN;
        if (group) {
          group.visible = true;
        }
        for (const mesh of meshes) {
          updateDissolveMesh(mesh, mesh.animationDuration, 0, 1);
        }
      }
      return;
    }

    const rawDissolve = scrollDataRef?.current?.heroDissolve ?? 0;
    const dissolve = Number.isFinite(rawDissolve)
      ? Math.min(1, Math.max(0, rawDissolve))
      : 0;

    if (Math.abs(dissolve - lastDesktopDissolveRef.current) <= 0.0001) return;
    lastDesktopDissolveRef.current = dissolve;
    lastCompactScrollRef.current = Number.NaN;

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
