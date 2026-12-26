'use client';

import { Suspense, useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Float, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { usePrefersReducedMotion } from "@/lib/reducedMotion";
import { markLogoReady } from "@/lib/sceneReadiness";
import AccretionRings from "./AccretionRings";
import { emitRingSync } from "./ringSync";

export interface ScrollData {
  progress: number;
  activeStage: number;
  heroDissolve: number;
  finaleDive: number;
}

interface LogoBlackHoleProps {
  scrollDataRef?: React.MutableRefObject<ScrollData>;
}

function Model() {
  const { scene } = useGLTF("/WhiteLogo3DThick.glb");
  const holderRef = useRef<THREE.Group>(null);

  useEffect(() => {
    const holder = holderRef.current;
    if (!holder) return;

    const clone = scene.clone(true);
    clone.position.set(-21.333106, 21.333324, -3.33025);
    const createdMaterials: THREE.MeshStandardMaterial[] = [];

    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        const material = new THREE.MeshStandardMaterial({
          color: 0xfcf7f8,
          metalness: 0.82,
          roughness: 0.2,
        });
        createdMaterials.push(material);
        mesh.material = material;
      }
    });

    holder.add(clone);
    markLogoReady();

    return () => {
      holder.remove(clone);
      createdMaterials.forEach((mat) => mat.dispose());
    };
  }, [scene]);

  return <group ref={holderRef} />;
}

useGLTF.preload("/WhiteLogo3DThick.glb");

export default function LogoBlackHole({ scrollDataRef }: LogoBlackHoleProps) {
  const logoGroupRef = useRef<THREE.Group>(null);
  const ringsGroupRef = useRef<THREE.Group>(null);
  const positionRef = useRef<THREE.Group>(null);
  const mouseRef = useRef({ x: 0, y: 0 });
  const syncCenter = useRef(new THREE.Vector3());
  const syncPoint = useRef(new THREE.Vector3());
  const reducedMotion = usePrefersReducedMotion();

  const baseRotationX = 0.12;
  const baseRotationY = 0.18;

  useEffect(() => {
    if (reducedMotion) {
      mouseRef.current.x = 0;
      mouseRef.current.y = 0;
      return;
    }

    const handleMouseMove = (e: MouseEvent) => {
      const vw = window.innerWidth || 1;
      const vh = window.innerHeight || 1;
      mouseRef.current.x = (e.clientX / vw) * 2 - 1;
      mouseRef.current.y = -(e.clientY / vh) * 2 + 1;
    };

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, [reducedMotion]);

  useFrame((state) => {
    if (!positionRef.current) return;

    const stage = scrollDataRef?.current?.activeStage ?? 0;
    const finaleDive = scrollDataRef?.current?.finaleDive ?? 0;
    const heroDissolve = scrollDataRef?.current?.heroDissolve ?? 0;
    const isCompactViewport = state.size.width <= 820;

    let targetX = 0;
    let targetY = 0;
    let targetZ = 0;
    let targetScale = 1.0;

    if (isCompactViewport) {
      targetX = 0;
      targetY = 0;
      targetZ = 0;
      targetScale = heroDissolve > 0.5 ? 0.82 : 1.0;
    } else {
      switch (stage) {
        case 0:
          targetX = 0;
          targetY = 0.05;
          targetZ = 0;
          targetScale = 1.0;
          break;
        case 1:
          targetX = 0;
          targetY = 0;
          targetZ = 0;
          targetScale = 0.88;
          break;
        case 2:
          targetX = 1.35;
          targetY = 0;
          targetZ = 0;
          targetScale = 0.95;
          break;
        case 3:
          targetX = 0;
          targetY = 0;
          targetZ = 0;
          targetScale = 0.88;
          break;
        case 4:
          targetX = -1.35;
          targetY = 0;
          targetZ = 0;
          targetScale = 0.95;
          break;
        case 5:
          targetX = 0;
          targetY = 0;
          targetZ = 0;
          targetScale = 0.82;
          break;
        case 6:
        default:
          targetX = 0;
          targetY = 0;
          targetScale = 1.0 + finaleDive * 3.5;
          targetZ = finaleDive * 3.6;
          break;
      }
    }

    const lerpFactor = reducedMotion ? 1 : 0.08;
    positionRef.current.position.x += (targetX - positionRef.current.position.x) * lerpFactor;
    positionRef.current.position.y += (targetY - positionRef.current.position.y) * lerpFactor;
    positionRef.current.position.z += (targetZ - positionRef.current.position.z) * lerpFactor;

    const currentScale = positionRef.current.scale.x;
    const nextScale = currentScale + (targetScale - currentScale) * lerpFactor;
    positionRef.current.scale.set(nextScale, nextScale, nextScale);

    const mx = reducedMotion ? 0 : mouseRef.current.x;
    const my = reducedMotion ? 0 : mouseRef.current.y;
    const tiltLerp = reducedMotion ? 1 : 0.06;

    if (logoGroupRef.current) {
      const targetLogoY = baseRotationY + mx * 0.042;
      const targetLogoX = baseRotationX - my * 0.042;
      logoGroupRef.current.rotation.y += (targetLogoY - logoGroupRef.current.rotation.y) * tiltLerp;
      logoGroupRef.current.rotation.x += (targetLogoX - logoGroupRef.current.rotation.x) * tiltLerp;
      logoGroupRef.current.position.x += (mx * 0.016 - logoGroupRef.current.position.x) * tiltLerp;
      logoGroupRef.current.position.y += (my * 0.016 - logoGroupRef.current.position.y) * tiltLerp;
    }

    if (ringsGroupRef.current) {
      const targetRingsY = baseRotationY + mx * 0.17;
      const targetRingsX = baseRotationX - my * 0.17;
      ringsGroupRef.current.rotation.y += (targetRingsY - ringsGroupRef.current.rotation.y) * tiltLerp;
      ringsGroupRef.current.rotation.x += (targetRingsX - ringsGroupRef.current.rotation.x) * tiltLerp;
      ringsGroupRef.current.position.x += (mx * 0.075 - ringsGroupRef.current.position.x) * tiltLerp;
      ringsGroupRef.current.position.y += (my * 0.075 - ringsGroupRef.current.position.y) * tiltLerp;

      if (stage === 1 || stage === 3) {
        const viewW = state.size.width;
        const viewH = state.size.height;
        const center = syncCenter.current;
        ringsGroupRef.current.getWorldPosition(center);
        center.project(state.camera);
        const cx = (center.x * 0.5 + 0.5) * viewW;
        const cy = (-center.y * 0.5 + 0.5) * viewH;

        const pt = syncPoint.current;
        pt.set(1.72, 0, 0);
        ringsGroupRef.current.localToWorld(pt);
        pt.project(state.camera);
        const midX = (pt.x * 0.5 + 0.5) * viewW;
        const midY = (-pt.y * 0.5 + 0.5) * viewH;
        const rMiddle = Math.hypot(midX - cx, midY - cy);

        pt.set(0, -1.15, 0);
        ringsGroupRef.current.localToWorld(pt);
        pt.project(state.camera);
        const inX = (pt.x * 0.5 + 0.5) * viewW;
        const inY = (-pt.y * 0.5 + 0.5) * viewH;
        const rInner = Math.hypot(inX - cx, inY - cy);

        pt.set(2.38, 0, 0);
        ringsGroupRef.current.localToWorld(pt);
        pt.project(state.camera);
        const outX = (pt.x * 0.5 + 0.5) * viewW;
        const outY = (-pt.y * 0.5 + 0.5) * viewH;
        const rOuter = Math.hypot(outX - cx, outY - cy);

        emitRingSync({ cx, cy, rOuter, rMiddle, rInner });
      }
    }
  });

  return (
    <group ref={positionRef}>
      <ambientLight intensity={1.5} />
      <directionalLight position={[5, 8, 6]} intensity={2.2} />
      <pointLight position={[-6, -4, 4]} intensity={24} color="#f9e900" />
      <pointLight position={[6, 4, 4]} intensity={30} color="#ffffff" />
      <pointLight position={[0, -5, -2]} intensity={12} color="#6e8898" />

      <Float
        speed={reducedMotion ? 0 : 1.4}
        rotationIntensity={reducedMotion ? 0 : 0.1}
        floatIntensity={reducedMotion ? 0 : 0.2}
      >
        <group>
          <group ref={logoGroupRef} rotation={[baseRotationX, baseRotationY, 0]}>
            <group scale={1.75 / 42.666}>
              <Suspense fallback={null}>
                <Model />
              </Suspense>
            </group>
          </group>

          <group ref={ringsGroupRef} rotation={[baseRotationX, baseRotationY, 0]}>
            <AccretionRings scrollDataRef={scrollDataRef} />
          </group>
        </group>
      </Float>
    </group>
  );
}
