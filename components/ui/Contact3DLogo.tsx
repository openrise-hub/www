'use client';

import { Suspense, useEffect, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Float, PerspectiveCamera, useGLTF, View } from "@react-three/drei";
import * as THREE from "three";
import { usePrefersReducedMotion } from "@/lib/reducedMotion";
import { setViewVisible } from "@/lib/webglViewport";
import { useWebGLStatus } from "./GlobalCanvas";

function StaticLogoFallback() {
  return (
    <div
      className="w-full h-full flex items-center justify-center border border-[rgba(249,233,0,0.28)] bg-[rgba(249,233,0,0.06)]"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 96 96"
        className="w-24 h-24 text-foreground"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <circle cx="48" cy="48" r="34" stroke="rgba(249,233,0,0.85)" strokeWidth="2.5" />
        <circle cx="48" cy="48" r="22" stroke="currentColor" strokeWidth="5" />
        <path d="M48 18 L58 48 L48 78 L38 48 Z" fill="rgba(249,233,0,0.2)" />
      </svg>
    </div>
  );
}

function LogoModel({
  mouseRef,
  reducedMotion,
}: {
  mouseRef: React.MutableRefObject<{ x: number; y: number }>;
  reducedMotion: boolean;
}) {
  const { scene } = useGLTF("/WhiteLogo3DThick.glb");
  const groupRef = useRef<THREE.Group>(null);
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
          metalness: 0.85,
          roughness: 0.24,
        });
        createdMaterials.push(material);
        mesh.material = material;
      }
    });

    holder.add(clone);

    return () => {
      holder.remove(clone);
      createdMaterials.forEach((mat) => mat.dispose());
    };
  }, [scene]);

  useFrame(() => {
    if (!groupRef.current) return;
    if (reducedMotion) {
      groupRef.current.rotation.y = 0.22;
      groupRef.current.rotation.x = 0.14;
      return;
    }
    const targetY = 0.22 + mouseRef.current.x * 0.18;
    const targetX = 0.14 - mouseRef.current.y * 0.18;
    groupRef.current.rotation.y += (targetY - groupRef.current.rotation.y) * 0.08;
    groupRef.current.rotation.x += (targetX - groupRef.current.rotation.x) * 0.08;
  });

  return (
    <group ref={groupRef} rotation={[0.14, 0.22, 0]}>
      <group ref={holderRef} scale={1.85 / 42.666} />
    </group>
  );
}

useGLTF.preload("/WhiteLogo3DThick.glb");

export default function Contact3DLogo() {
  const containerRef = useRef<HTMLDivElement>(null);
  const mouseRef = useRef({ x: 0, y: 0 });
  const rectRef = useRef<{ left: number; top: number; width: number; height: number } | null>(null);
  const { available } = useWebGLStatus();
  const reducedMotion = usePrefersReducedMotion();
  const [isInView, setIsInView] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setViewVisible("contact", false);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        const visible = entry.isIntersecting;
        setIsInView(visible);
        setViewVisible("contact", visible);
      },
      { rootMargin: "250px" }
    );
    observer.observe(el);

    return () => {
      observer.disconnect();
      setViewVisible("contact", false);
    };
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !isInView || !available || reducedMotion) return;

    const updateRect = () => {
      const r = el.getBoundingClientRect();
      rectRef.current = { left: r.left, top: r.top, width: r.width, height: r.height };
    };

    updateRect();
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(updateRect) : null;
    observer?.observe(el);

    const handleMouseMove = (e: MouseEvent) => {
      const rect = rectRef.current;
      if (!rect || rect.width <= 0 || rect.height <= 0) return;
      const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      mouseRef.current.x = Math.max(-1.5, Math.min(1.5, x));
      mouseRef.current.y = Math.max(-1.5, Math.min(1.5, y));
    };

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    window.addEventListener("resize", updateRect, { passive: true });
    window.addEventListener("scroll", updateRect, { passive: true });
    return () => {
      observer?.disconnect();
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("resize", updateRect);
      window.removeEventListener("scroll", updateRect);
    };
  }, [isInView, available, reducedMotion]);

  return (
    <div
      ref={containerRef}
      className="relative w-44 h-44 sm:w-56 sm:h-56 md:w-64 md:h-64 flex flex-col items-center justify-center select-none"
    >
      {available ? (
        <View visible={isInView} className="w-full h-full pointer-events-none">
          <PerspectiveCamera makeDefault position={[0, 0, 4.3]} fov={32} />
          <ambientLight intensity={1.3} />
          <directionalLight position={[5, 7, 5]} intensity={2.2} />
          <pointLight position={[-5, -3, 3]} intensity={16} color="#f9e900" />
          <pointLight position={[5, 3, 3]} intensity={22} color="#ffffff" />
          <pointLight position={[0, -4, -2]} intensity={8} color="#6e8898" />

          <Float
            speed={reducedMotion ? 0 : 1.5}
            rotationIntensity={reducedMotion ? 0 : 0.12}
            floatIntensity={reducedMotion ? 0 : 0.2}
          >
            <Suspense fallback={null}>
              <LogoModel mouseRef={mouseRef} reducedMotion={reducedMotion} />
            </Suspense>
          </Float>
        </View>
      ) : (
        <StaticLogoFallback />
      )}
    </div>
  );
}
