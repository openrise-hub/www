'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePrefersReducedMotion } from "@/lib/reducedMotion";
import { markReadyFallback, useSceneReadiness } from "@/lib/sceneReadiness";
import {
  computeCellDissolveState,
  generateRosetteCircles,
  hashCellTone,
} from "./pixelMosaicMath";

const CELL_SIZE = 11;
const CHARCOAL_PALETTE = [
  "#181817",
  "#1d1d1c",
  "#222220",
  "#272725",
  "#2c2c2a",
  "#32322f",
];
const BAND_PALETTE = [
  "#242d32",
  "#2b363d",
  "#323f47",
  "#3a4952",
  "#42535d",
  "#20282d",
];

function OrbitalMark({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 44 44"
      className={className}
      fill="none"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="9.5" stroke="#fcf7f8" strokeWidth="1.6" />
      <circle cx="33" cy="11" r="9.5" stroke="#fcf7f8" strokeWidth="1.6" />
      <circle cx="11" cy="33" r="9.5" stroke="#fcf7f8" strokeWidth="1.6" />
      <circle cx="33" cy="33" r="9.5" stroke="#f9e900" strokeWidth="1.6" />
      <circle cx="11" cy="11" r="2.2" fill="#fcf7f8" />
      <circle cx="33" cy="11" r="2.2" fill="#f9e900" />
      <circle cx="11" cy="33" r="2.2" fill="#fcf7f8" />
      <circle cx="33" cy="33" r="2.2" fill="#f9e900" />
    </svg>
  );
}

function DotMatrix({
  cols,
  rows,
  activeRatio = 0,
  stepped = false,
  className = "",
}: {
  cols: number;
  rows: number;
  activeRatio?: number;
  stepped?: boolean;
  className?: string;
}) {
  const dots: { key: string; cx: number; cy: number; active: boolean }[] = [];
  const total = cols * rows;
  const activeCount = Math.round(total * Math.max(0, Math.min(1, activeRatio)));
  let idx = 0;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (stepped && ((r === 0 && c < 2) || (r === 3 && c >= cols - 2))) {
        continue;
      }
      dots.push({
        key: `${r}-${c}`,
        cx: 4 + c * 9,
        cy: 4 + r * 9,
        active: idx < activeCount,
      });
      idx++;
    }
  }

  return (
    <svg
      viewBox={`0 0 ${cols * 9} ${rows * 9}`}
      className={className}
      fill="none"
      aria-hidden="true"
    >
      {dots.map((dot) => (
        <circle
          key={dot.key}
          cx={dot.cx}
          cy={dot.cy}
          r="2.2"
          fill={dot.active ? "#f9e900" : "rgba(252,247,248,0.28)"}
        />
      ))}
    </svg>
  );
}

type LoaderPhase = "loading" | "dissolving" | "done";

export default function SceneLoader() {
  const readiness = useSceneReadiness();
  const reducedMotion = usePrefersReducedMotion();
  const [phase, setPhase] = useState<LoaderPhase>("loading");
  const [passThrough, setPassThrough] = useState(false);

  const loaderRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gridRef = useRef<{ cols: number; rows: number; width: number; height: number }>({
    cols: 0,
    rows: 0,
    width: 0,
    height: 0,
  });
  const dissolveRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const startedTransitionRef = useRef(false);

  const rosetteCircles = useMemo(() => generateRosetteCircles(142, 14), []);

  const drawMosaic = useCallback((dissolveProgress: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { cols, rows, width, height } = gridRef.current;
    if (cols <= 0 || rows <= 0) return;

    ctx.clearRect(0, 0, width, height);

    const bandTop = height * 0.56;
    const bandBottom = height * 0.8;

    for (let r = 0; r < rows; r++) {
      const y = r * CELL_SIZE;
      const inBand = y + CELL_SIZE * 0.5 >= bandTop && y + CELL_SIZE * 0.5 <= bandBottom;

      for (let c = 0; c < cols; c++) {
        const state = computeCellDissolveState(c, r, cols, rows, dissolveProgress);
        if (state === "clear") continue;

        const x = c * CELL_SIZE;
        if (state === "rim") {
          ctx.fillStyle = "#f9e900";
          ctx.fillRect(x, y, CELL_SIZE, CELL_SIZE);
          continue;
        }

        const h = hashCellTone(c, r);
        const h2 = hashCellTone(c + 137, r + 293);

        if (inBand) {
          if (h2 > 0.972) {
            ctx.fillStyle = "rgba(249, 233, 0, 0.34)";
          } else {
            const idx = Math.floor(h * BAND_PALETTE.length);
            ctx.fillStyle = BAND_PALETTE[idx];
          }
        } else if (h2 > 0.991) {
          ctx.fillStyle = "rgba(249, 233, 0, 0.16)";
        } else {
          const idx = Math.floor(h * CHARCOAL_PALETTE.length);
          ctx.fillStyle = CHARCOAL_PALETTE[idx];
        }

        ctx.fillRect(x, y, CELL_SIZE, CELL_SIZE);
      }
    }
  }, []);

  const resizeAndPaint = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const width =
      loaderRef.current?.clientWidth || document.documentElement.clientWidth || window.innerWidth;
    const height =
      loaderRef.current?.clientHeight || document.documentElement.clientHeight || window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.max(1, Math.floor(width * dpr));
    canvas.height = Math.max(1, Math.floor(height * dpr));
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    gridRef.current = {
      cols: Math.ceil(width / CELL_SIZE),
      rows: Math.ceil(height / CELL_SIZE),
      width,
      height,
    };

    drawMosaic(dissolveRef.current);
  }, [drawMosaic]);

  useEffect(() => {
    if (phase === "done") return;
    resizeAndPaint();
    window.addEventListener("resize", resizeAndPaint, { passive: true });
    return () => {
      window.removeEventListener("resize", resizeAndPaint);
    };
  }, [phase, resizeAndPaint]);

  useEffect(() => {
    if (phase !== "loading") return;
    const preventScroll = (event: Event) => {
      event.preventDefault();
    };
    window.addEventListener("wheel", preventScroll, { passive: false });
    window.addEventListener("touchmove", preventScroll, { passive: false });
    return () => {
      window.removeEventListener("wheel", preventScroll);
      window.removeEventListener("touchmove", preventScroll);
    };
  }, [phase]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      markReadyFallback();
    }, 4500);
    return () => {
      window.clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    if (!readiness.ready || startedTransitionRef.current) return;
    startedTransitionRef.current = true;

    if (reducedMotion) {
      const startTimer = window.setTimeout(() => {
        setPhase("dissolving");
        setPassThrough(true);
      }, 0);
      const endTimer = window.setTimeout(() => {
        setPhase("done");
      }, 220);
      return () => {
        window.clearTimeout(startTimer);
        window.clearTimeout(endTimer);
      };
    }

    const settleTimer = window.setTimeout(() => {
      setPhase("dissolving");
      const startTime = performance.now();
      const dissolveDelay = 120;
      const dissolveDuration = 680;
      let releasedPointer = false;

      const step = (now: number) => {
        const elapsed = now - startTime;
        const raw = Math.max(0, Math.min(1, (elapsed - dissolveDelay) / dissolveDuration));
        const eased = 1 - Math.pow(1 - raw, 2.2);
        dissolveRef.current = eased;
        drawMosaic(eased);

        if (!releasedPointer && eased >= 0.45) {
          releasedPointer = true;
          setPassThrough(true);
        }

        if (raw < 1) {
          rafRef.current = window.requestAnimationFrame(step);
        } else {
          rafRef.current = null;
          setPhase("done");
        }
      };

      rafRef.current = window.requestAnimationFrame(step);
    }, 160);

    return () => {
      window.clearTimeout(settleTimer);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [readiness.ready, reducedMotion, drawMosaic]);

  if (phase === "done") {
    return null;
  }

  const isDissolving = phase === "dissolving";
  const pct = String(Math.round(readiness.progress)).padStart(2, "0");

  return (
    <div
      ref={loaderRef}
      role="status"
      aria-live="polite"
      aria-label="Loading Openrise 3D experience"
      data-phase={phase}
      className={`scene-loader ${isDissolving ? "is-dissolving" : ""} ${
        passThrough ? "pointer-events-none" : "pointer-events-auto"
      }`}
    >
      <div className="scene-loader-fallback" aria-hidden="true">
        <div className="scene-loader-fallback-band" />
      </div>

      <canvas
        ref={canvasRef}
        className="scene-loader-canvas"
        aria-hidden="true"
      />

      <div className="scene-loader-grid">
        <div className="scene-loader-topbar">
          <div className="flex flex-col gap-3 items-start">
            <OrbitalMark className="w-8 h-8 sm:w-10 sm:h-10" />
            <div className="font-mono text-[0.65rem] sm:text-xs leading-tight tracking-[0.14em] text-[#fcf7f8]/80 uppercase">
              <div className="text-lemon font-bold tabular-nums">2026</div>
              <div>OPENRISE</div>
              <div>TECH</div>
            </div>
          </div>

          <svg
            viewBox="0 0 24 14"
            className="w-4 h-3 sm:w-5 sm:h-3.5 text-lemon shrink-0 mt-1"
            fill="currentColor"
            aria-hidden="true"
          >
            <polygon points="0,0 24,0 12,14" />
          </svg>

          <div className="text-right font-mono text-[0.62rem] sm:text-[0.7rem] leading-tight tracking-[0.14em] text-[#fcf7f8]/85 uppercase font-bold">
            <div>BUILT BY</div>
            <div>DEVELOPERS</div>
            <div className="text-lemon">FOR EVERYONE</div>
          </div>
        </div>

        <div className="scene-loader-hero-row">
          <div className="scene-loader-wordmark-wrap">
            <div className="scene-loader-wordmark">
              <span>OPENRISE</span>
              <span>
                COLLECTIVE<span className="text-lemon">.</span>
              </span>
            </div>
          </div>
        </div>

        <div className="scene-loader-mid-row">
          <div className="flex flex-col gap-1">
            <div className="text-xl sm:text-2xl md:text-3xl font-extrabold leading-[0.95] tracking-[-0.03em] text-foreground uppercase">
              <div>BUILD</div>
              <div>USEFUL</div>
              <div className="text-lemon">TOOLS.</div>
            </div>
          </div>

          <div className="hidden md:flex items-start gap-10">
            <DotMatrix
              cols={3}
              rows={5}
              activeRatio={readiness.progress / 100}
              className="w-6 h-10 shrink-0"
            />
            <div className="font-mono text-[0.68rem] tracking-[0.18em] text-[#b8c4cc] uppercase pt-0.5">
              <div className="text-lemon font-bold">{readiness.stageLabel}</div>
              <div className="tabular-nums mt-0.5">{pct}%</div>
            </div>
          </div>

          <div className="hidden sm:flex items-start gap-6 ml-auto">
            <div className="font-mono text-[0.62rem] sm:text-[0.68rem] leading-tight tracking-[0.14em] text-[#d6ded9] uppercase font-semibold">
              <div>BUILD.</div>
              <div>MENTOR.</div>
              <div>SCALE.</div>
            </div>
            <OrbitalMark className="w-8 h-8 sm:w-9 sm:h-9 shrink-0" />
          </div>
        </div>

        <div className="scene-loader-centerpiece">
          <div className="scene-loader-rosette-frame">
            <svg
              viewBox="0 0 14 24"
              className="w-2.5 h-4 sm:w-3 sm:h-5 text-lemon shrink-0"
              fill="currentColor"
              aria-hidden="true"
            >
              <polygon points="0,0 14,12 0,24" />
            </svg>

            <svg
              viewBox="-310 -310 620 620"
              className="scene-loader-rosette"
              fill="none"
              aria-hidden="true"
            >
              {rosetteCircles.map((circle) => {
                const isInner = circle.ringIndex < 5;
                return (
                  <circle
                    key={`${circle.quadrant}-${circle.ringIndex}`}
                    cx={circle.cx}
                    cy={circle.cy}
                    r={circle.r}
                    stroke={
                      isInner
                        ? "rgba(249, 233, 0, 0.72)"
                        : "rgba(252, 247, 248, 0.62)"
                    }
                    strokeWidth={isInner ? "1.6" : "1.2"}
                  />
                );
              })}
            </svg>

            <svg
              viewBox="0 0 14 24"
              className="w-2.5 h-4 sm:w-3 sm:h-5 text-lemon shrink-0"
              fill="currentColor"
              aria-hidden="true"
            >
              <polygon points="14,0 0,12 14,24" />
            </svg>
          </div>

          <div className="scene-loader-side-meta">
            <div className="scene-loader-vertical-pct tabular-nums">
              {pct}%
            </div>
            <div className="flex flex-col items-end gap-4">
              <DotMatrix
                cols={5}
                rows={4}
                stepped
                activeRatio={readiness.progress / 100}
                className="w-10 h-8 hidden sm:block"
              />
              <div className="text-right font-sans font-extrabold text-xl sm:text-3xl leading-[0.9] tracking-[-0.03em] uppercase text-foreground">
                <div>OPEN</div>
                <div className="text-lemon">SOURCE</div>
              </div>
            </div>
          </div>
        </div>

        <div className="scene-loader-bottombar">
          <div className="flex items-center gap-3">
            <DotMatrix
              cols={3}
              rows={3}
              activeRatio={readiness.progress / 100}
              className="w-6 h-6 shrink-0"
            />
            <span className="font-mono text-[0.65rem] tracking-[0.16em] text-lemon uppercase md:hidden">
              {readiness.stageLabel}
            </span>
          </div>

          <svg
            viewBox="0 0 24 14"
            className="w-4 h-3 sm:w-5 sm:h-3.5 text-lemon shrink-0"
            fill="currentColor"
            aria-hidden="true"
          >
            <polygon points="0,14 24,14 12,0" />
          </svg>

          <div className="flex items-center gap-4 sm:gap-6">
            <div className="text-right font-mono text-[0.62rem] sm:text-[0.68rem] leading-tight tracking-[0.14em] text-[#fcf7f8]/85 uppercase font-bold">
              <div>BUILT IN</div>
              <div>THE OPEN.</div>
            </div>
            <OrbitalMark className="w-7 h-7 sm:w-9 sm:h-9 shrink-0" />
          </div>
        </div>
      </div>

      <span className="sr-only">
        {readiness.stageLabel} {pct} percent complete
      </span>
    </div>
  );
}
