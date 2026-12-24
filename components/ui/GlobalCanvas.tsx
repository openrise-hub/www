'use client';

import {
  Component,
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { Preload, View } from "@react-three/drei";
import { usePrefersReducedMotion } from "@/lib/reducedMotion";
import {
  markCanvasReady,
  markWebGLUnavailable,
  useSceneReadiness,
} from "@/lib/sceneReadiness";
import { useCanvasFrameloop, type CanvasFrameloop } from "@/lib/webglViewport";

interface WebGLStatusValue {
  available: boolean;
  contextLost: boolean;
}

const WebGLStatusContext = createContext<WebGLStatusValue>({
  available: true,
  contextLost: false,
});

export function useWebGLStatus(): WebGLStatusValue {
  return useContext(WebGLStatusContext);
}

let cachedWebGLSupport: boolean | null = null;

function getClientWebGLSupport(): boolean {
  if (cachedWebGLSupport !== null) return cachedWebGLSupport;
  try {
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext("webgl", { failIfMajorPerformanceCaveat: false });
    cachedWebGLSupport = Boolean(gl);
  } catch {
    cachedWebGLSupport = false;
  }
  return cachedWebGLSupport;
}

function subscribeNoop(): () => void {
  return () => {};
}

class WebGLErrorBoundary extends Component<
  { children: ReactNode; onError: () => void },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

function FrameloopInvalidator({ frameloop }: { frameloop: CanvasFrameloop }) {
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    invalidate();
    if (frameloop !== "demand") return;

    const handleInvalidate = () => {
      invalidate();
    };
    window.addEventListener("scroll", handleInvalidate, { passive: true });
    window.addEventListener("resize", handleInvalidate, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleInvalidate);
      window.removeEventListener("resize", handleInvalidate);
    };
  }, [frameloop, invalidate]);

  return null;
}

export default function GlobalCanvas({ children }: { children: ReactNode }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const cleanupRef = useRef<(() => void) | null>(null);
  const webglSupported = useSyncExternalStore(
    subscribeNoop,
    getClientWebGLSupport,
    () => true
  );
  const [boundaryFailed, setBoundaryFailed] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const reducedMotion = usePrefersReducedMotion();
  const readiness = useSceneReadiness();
  const frameloop = useCanvasFrameloop(reducedMotion, readiness.ready);

  const hasWebGL = webglSupported && !boundaryFailed;

  useEffect(() => {
    if (!hasWebGL) {
      markWebGLUnavailable();
    }
  }, [hasWebGL]);

  useEffect(() => {
    return () => {
      cleanupRef.current?.();
      cleanupRef.current = null;
    };
  }, []);

  const status = useMemo<WebGLStatusValue>(
    () => ({
      available: hasWebGL && !contextLost,
      contextLost,
    }),
    [hasWebGL, contextLost]
  );

  return (
    <WebGLStatusContext.Provider value={status}>
      <div ref={containerRef} style={{ position: "relative", width: "100%", height: "100%" }}>
        {children}
        {hasWebGL && (
          <WebGLErrorBoundary onError={() => setBoundaryFailed(true)}>
            <Canvas
              dpr={[1, 2]}
              eventSource={containerRef as React.RefObject<HTMLDivElement>}
              eventPrefix="client"
              style={{
                position: "fixed",
                top: 0,
                left: 0,
                width: "100vw",
                height: "100vh",
                pointerEvents: "none",
                zIndex: 0,
              }}
              gl={{
                antialias: true,
                alpha: true,
                stencil: false,
                powerPreference: "high-performance",
              }}
              frameloop={frameloop}
              onCreated={({ gl }) => {
                markCanvasReady();
                cleanupRef.current?.();
                const canvas = gl.domElement;
                const onLost = (event: Event) => {
                  event.preventDefault();
                  setContextLost(true);
                };
                const onRestored = () => {
                  setContextLost(false);
                };
                canvas.addEventListener("webglcontextlost", onLost);
                canvas.addEventListener("webglcontextrestored", onRestored);
                cleanupRef.current = () => {
                  canvas.removeEventListener("webglcontextlost", onLost);
                  canvas.removeEventListener("webglcontextrestored", onRestored);
                };
              }}
            >
              <FrameloopInvalidator frameloop={frameloop} />
              <View.Port />
              <Preload all />
            </Canvas>
          </WebGLErrorBoundary>
        )}
      </div>
    </WebGLStatusContext.Provider>
  );
}
