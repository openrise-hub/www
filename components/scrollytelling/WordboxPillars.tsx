'use client';

import { useCallback, useEffect, useRef, useState } from "react";
import { computeCardSlice } from "./wordboxPath";
import { subscribeRingSync, type RingSyncData } from "./ringSync";

interface Pillar {
  id: number;
  word: string;
  desc: string;
  posClass: string;
  alignClass: string;
}

const PILLARS: Pillar[] = [
  {
    id: 1,
    word: "Build.",
    desc: "Crafting useful software tools designed to solve real problems for everyone in the open-source ecosystem.",
    posClass: "sing-wordbox--p1",
    alignClass: "items-start text-left",
  },
  {
    id: 2,
    word: "Mentor.",
    desc: "Providing a supportive space for junior developers to master Git workflows, RFCs, and true collaboration.",
    posClass: "sing-wordbox--p2",
    alignClass: "items-end text-right",
  },
  {
    id: 3,
    word: "Scale.",
    desc: "Shipping code that stays fast and doesn't break.",
    posClass: "sing-wordbox--p3",
    alignClass: "items-center text-center",
  },
];

interface CachedRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export default function WordboxPillars({ isActive = false }: { isActive?: boolean }) {
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const pathARefs = useRef<(SVGPathElement | null)[]>([]);
  const pathBRefs = useRef<(SVGPathElement | null)[]>([]);
  const sliceRefs = useRef<(SVGPathElement | null)[]>([]);
  const rectsRef = useRef<(CachedRect | null)[]>([null, null, null]);
  const lastRingRef = useRef<RingSyncData | null>(null);
  const [cardDims, setCardDims] = useState<{ w: number; h: number }[]>([
    { w: 270, h: 145 },
    { w: 270, h: 145 },
    { w: 270, h: 145 },
  ]);

  const applySliceFromCache = useCallback((data: RingSyncData) => {
    rectsRef.current.forEach((rect, idx) => {
      if (!rect || rect.width <= 1 || rect.height <= 1) return;

      const cx = data.cx - rect.left;
      const cy = data.cy - rect.top;
      const radius = idx === 2 ? data.rInner : data.rMiddle;

      const { pathA, pathB, sliceLine } = computeCardSlice(
        rect.width,
        rect.height,
        cx,
        cy,
        radius,
        14
      );

      pathARefs.current[idx]?.setAttribute("d", pathA);
      pathBRefs.current[idx]?.setAttribute("d", pathB);
      sliceRefs.current[idx]?.setAttribute("d", sliceLine);
    });
  }, []);

  const measureRects = useCallback(() => {
    const nextDims = cardRefs.current.map((el, idx) => {
      if (!el) {
        rectsRef.current[idx] = null;
        return { w: 270, h: 145 };
      }
      const r = el.getBoundingClientRect();
      rectsRef.current[idx] = { left: r.left, top: r.top, width: r.width, height: r.height };
      return { w: Math.max(1, r.width), h: Math.max(1, r.height) };
    });
    setCardDims(nextDims);
    if (lastRingRef.current) {
      applySliceFromCache(lastRingRef.current);
    }
  }, [applySliceFromCache]);

  useEffect(() => {
    measureRects();
    const observer =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(measureRects) : null;
    cardRefs.current.forEach((el) => {
      if (el) observer?.observe(el);
    });
    window.addEventListener("resize", measureRects, { passive: true });
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", measureRects);
    };
  }, [measureRects, isActive]);

  useEffect(() => {
    if (!isActive) return;

    const handleRing = (data: RingSyncData) => {
      lastRingRef.current = data;
      applySliceFromCache(data);
    };

    const unsubscribe = subscribeRingSync(handleRing);
    return () => unsubscribe();
  }, [isActive, applySliceFromCache]);

  return (
    <div className="sing-pillars-container">
      {PILLARS.map((pillar, idx) => (
        <div
          key={pillar.id}
          ref={(el) => {
            cardRefs.current[idx] = el;
          }}
          className={`sing-wordbox ${pillar.posClass} ${isActive ? "" : "pointer-events-none"}`}
        >
          <svg
            className="sing-wordbox-frame"
            viewBox={`0 0 ${cardDims[idx]?.w || 270} ${cardDims[idx]?.h || 145}`}
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              className="sing-wordbox-bg-b"
              d=""
              ref={(el) => {
                pathBRefs.current[idx] = el;
              }}
            />
            <path
              className="sing-wordbox-bg-a"
              d=""
              ref={(el) => {
                pathARefs.current[idx] = el;
              }}
            />
            <path
              className="sing-wordbox-slice-line"
              d=""
              ref={(el) => {
                sliceRefs.current[idx] = el;
              }}
            />
          </svg>

          <div className={`relative z-10 flex flex-col gap-1 w-full ${pillar.alignClass}`}>
            <span className="sing-wordbox-t">
              <span className="sing-wordbox-num">{pillar.id}.</span>
              {pillar.word}
            </span>
            <p className="sing-wordbox-desc">{pillar.desc}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
