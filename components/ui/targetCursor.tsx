'use client';

import React, { useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { gsap } from "gsap";
import {
  computeCornerTargets,
  computeRestingCornerOffsets,
  isTargetBlockedByInert,
  lerpCornerOffsets,
  shouldPromoteCursorForToggle,
  type CursorPoint,
} from "./targetCursorMath";

export interface TargetCursorProps {
  targetSelector?: string;
  spinDuration?: number;
  hideDefaultCursor?: boolean;
  hoverDuration?: number;
  parallaxOn?: boolean;
}

const CURSOR_MEDIA_QUERY = "(pointer: fine) and (hover: hover)";
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function getClientCursorEnabled(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  const hasFineHover = window.matchMedia(CURSOR_MEDIA_QUERY).matches;
  const reduced = window.matchMedia(REDUCED_MOTION_QUERY).matches;
  return hasFineHover && !reduced;
}

function subscribeCursorMedia(onChange: () => void): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return () => {};
  }
  const fineHover = window.matchMedia(CURSOR_MEDIA_QUERY);
  const reduced = window.matchMedia(REDUCED_MOTION_QUERY);
  fineHover.addEventListener("change", onChange);
  reduced.addEventListener("change", onChange);
  return () => {
    fineHover.removeEventListener("change", onChange);
    reduced.removeEventListener("change", onChange);
  };
}

const TargetCursor: React.FC<TargetCursorProps> = ({
  targetSelector = ".cursor-target",
  spinDuration = 3,
  hideDefaultCursor = true,
  hoverDuration = 0.3,
  parallaxOn = true,
}) => {
  const cursorRef = useRef<HTMLDivElement>(null);
  const cornersRef = useRef<NodeListOf<HTMLDivElement> | null>(null);
  const spinTl = useRef<gsap.core.Timeline | null>(null);
  const dotRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef<CursorPoint>({ x: 0, y: 0 });
  const targetCornerPositionsRef = useRef<CursorPoint[] | null>(null);
  const cornerOffsetsRef = useRef<CursorPoint[]>(computeRestingCornerOffsets(12));
  const tickerFnRef = useRef<(() => void) | null>(null);
  const activeStrengthRef = useRef({ current: 0 });

  const enabled = useSyncExternalStore(
    subscribeCursorMedia,
    getClientCursorEnabled,
    () => false
  );

  const constants = useMemo(() => ({ borderWidth: 3, cornerSize: 12 }), []);

  useEffect(() => {
    if (!enabled || !cursorRef.current) return;

    const activeStrengthObj = activeStrengthRef.current;
    const cursor = cursorRef.current;
    const corners = Array.from(
      cursor.querySelectorAll<HTMLDivElement>(".target-cursor-corner")
    );
    cornersRef.current = cursor.querySelectorAll<HTMLDivElement>(".target-cursor-corner");

    const restingOffsets = computeRestingCornerOffsets(constants.cornerSize);
    cornerOffsetsRef.current = restingOffsets.map((point) => ({ x: point.x, y: point.y }));

    let activeTarget: Element | null = null;
    let currentLeaveHandler: (() => void) | null = null;
    let resumeTimeout: ReturnType<typeof setTimeout> | null = null;

    const startX = window.innerWidth / 2;
    const startY = window.innerHeight / 2;
    pointerRef.current.x = startX;
    pointerRef.current.y = startY;

    gsap.set(cursor, {
      xPercent: -50,
      yPercent: -50,
      x: startX,
      y: startY,
      opacity: 0,
    });

    const cursorQuickX = gsap.quickTo(cursor, "x", { duration: 0.1, ease: "power3.out" });
    const cursorQuickY = gsap.quickTo(cursor, "y", { duration: 0.1, ease: "power3.out" });
    const cornerDuration = parallaxOn ? 0.2 : 0.05;
    const cornerQuickSetters = corners.map((corner) => ({
      x: gsap.quickTo(corner, "x", { duration: cornerDuration, ease: "power1.out" }),
      y: gsap.quickTo(corner, "y", { duration: cornerDuration, ease: "power1.out" }),
    }));

    const setCursorActiveClass = (active: boolean) => {
      if (!hideDefaultCursor) return;
      document.body.classList.toggle("custom-cursor-active", active);
      cursor.style.opacity = active ? "1" : "0";
    };

    const cleanupTarget = (target: Element) => {
      if (currentLeaveHandler) {
        target.removeEventListener("mouseleave", currentLeaveHandler);
      }
      currentLeaveHandler = null;
    };

    const createSpinTimeline = () => {
      spinTl.current?.kill();
      spinTl.current = gsap
        .timeline({ repeat: -1 })
        .to(cursor, {
          rotation: "+=360",
          duration: spinDuration,
          ease: "none",
        });
    };

    createSpinTimeline();

    const tickerFn = () => {
      const targets = targetCornerPositionsRef.current;
      if (!targets) return;
      const strength = activeStrengthRef.current.current;
      if (strength === 0) return;

      const nextOffsets = lerpCornerOffsets(
        cornerOffsetsRef.current,
        targets,
        pointerRef.current.x,
        pointerRef.current.y,
        strength
      );
      cornerOffsetsRef.current = nextOffsets;

      for (let i = 0; i < cornerQuickSetters.length; i++) {
        cornerQuickSetters[i].x(nextOffsets[i].x);
        cornerQuickSetters[i].y(nextOffsets[i].y);
      }
    };

    tickerFnRef.current = tickerFn;

    const isTextInput = (el: EventTarget | null): boolean => {
      if (!(el instanceof Element)) return false;
      return Boolean(el.closest("input, textarea, select, [contenteditable='true']"));
    };

    const moveHandler = (e: MouseEvent) => {
      setCursorActiveClass(!isTextInput(e.target));
      pointerRef.current.x = e.clientX;
      pointerRef.current.y = e.clientY;
      cursorQuickX(e.clientX);
      cursorQuickY(e.clientY);
    };

    const keyDownHandler = (e: KeyboardEvent) => {
      if (e.key === "Tab") {
        setCursorActiveClass(false);
      }
    };

    const windowLeaveHandler = () => {
      setCursorActiveClass(false);
    };

    const scrollHandler = () => {
      if (!activeTarget) return;
      const elementUnderMouse = document.elementFromPoint(
        pointerRef.current.x,
        pointerRef.current.y
      );
      const isStillOverTarget =
        elementUnderMouse &&
        (elementUnderMouse === activeTarget ||
          elementUnderMouse.closest(targetSelector) === activeTarget);
      if (!isStillOverTarget) {
        currentLeaveHandler?.();
      }
    };

    const mouseDownHandler = () => {
      if (!dotRef.current || !cursorRef.current) return;
      gsap.to(dotRef.current, { scale: 0.7, duration: 0.2 });
      gsap.to(cursorRef.current, { scale: 0.9, duration: 0.15 });
    };

    const mouseUpHandler = () => {
      if (!dotRef.current || !cursorRef.current) return;
      gsap.to(dotRef.current, { scale: 1, duration: 0.2 });
      gsap.to(cursorRef.current, { scale: 1, duration: 0.15 });
    };

    const enterHandler = (e: MouseEvent) => {
      if (isTextInput(e.target)) {
        setCursorActiveClass(false);
        return;
      }

      const directTarget = e.target as Element;
      let target: Element | null = null;
      let current: Element | null = directTarget;
      while (current && current !== document.body) {
        if (current.matches(targetSelector)) {
          target = current;
          break;
        }
        current = current.parentElement;
      }
      if (!target || !cursorRef.current) return;

      const computed = window.getComputedStyle(target);
      if (
        computed.display === "none" ||
        computed.visibility === "hidden" ||
        computed.opacity === "0" ||
        computed.pointerEvents === "none"
      ) {
        return;
      }
      if (
        "checkVisibility" in target &&
        !target.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })
      ) {
        return;
      }

      if (activeTarget === target) return;
      if (activeTarget) cleanupTarget(activeTarget);
      if (resumeTimeout) {
        clearTimeout(resumeTimeout);
        resumeTimeout = null;
      }

      activeTarget = target;
      spinTl.current?.pause();
      gsap.set(cursorRef.current, { rotation: 0 });

      const rect = target.getBoundingClientRect();
      const targets = computeCornerTargets(rect, constants.borderWidth, constants.cornerSize);
      targetCornerPositionsRef.current = targets;

      gsap.ticker.add(tickerFnRef.current!);
      gsap.to(activeStrengthRef.current, {
        current: 1,
        duration: hoverDuration,
        ease: "power2.out",
      });

      const snapped = lerpCornerOffsets(
        cornerOffsetsRef.current,
        targets,
        pointerRef.current.x,
        pointerRef.current.y,
        1
      );
      cornerOffsetsRef.current = snapped;
      for (let i = 0; i < cornerQuickSetters.length; i++) {
        cornerQuickSetters[i].x(snapped[i].x);
        cornerQuickSetters[i].y(snapped[i].y);
      }

      const leaveHandler = () => {
        gsap.ticker.remove(tickerFnRef.current!);
        targetCornerPositionsRef.current = null;
        gsap.set(activeStrengthRef.current, { current: 0, overwrite: true });
        activeTarget = null;

        const reset = computeRestingCornerOffsets(constants.cornerSize);
        cornerOffsetsRef.current = reset;
        for (let i = 0; i < cornerQuickSetters.length; i++) {
          cornerQuickSetters[i].x(reset[i].x);
          cornerQuickSetters[i].y(reset[i].y);
        }

        resumeTimeout = setTimeout(() => {
          if (!activeTarget && cursorRef.current) {
            createSpinTimeline();
          }
          resumeTimeout = null;
        }, 50);
        cleanupTarget(target);
      };
      currentLeaveHandler = leaveHandler;
      target.addEventListener("mouseleave", leaveHandler);
    };

    const promoteToTopLayer = () => {
      if (typeof cursor.showPopover !== "function" || !cursor.isConnected) return;
      try {
        if (cursor.matches(":popover-open")) {
          cursor.hidePopover();
        }
        cursor.showPopover();
      } catch {
      }
    };

    promoteToTopLayer();

    let promoteQueued = false;
    const handleTopLayerToggle = (e: Event) => {
      if (!shouldPromoteCursorForToggle(e, cursor)) return;
      if (isTargetBlockedByInert(activeTarget)) {
        currentLeaveHandler?.();
      }
      if (promoteQueued) return;
      promoteQueued = true;
      queueMicrotask(() => {
        promoteQueued = false;
        promoteToTopLayer();
      });
    };

    window.addEventListener("mousemove", moveHandler, { passive: true });
    window.addEventListener("keydown", keyDownHandler);
    document.addEventListener("mouseleave", windowLeaveHandler);
    document.addEventListener("toggle", handleTopLayerToggle, true);
    window.addEventListener("mouseover", enterHandler as EventListener);
    window.addEventListener("scroll", scrollHandler, { passive: true });
    window.addEventListener("mousedown", mouseDownHandler);
    window.addEventListener("mouseup", mouseUpHandler);

    return () => {
      if (resumeTimeout) clearTimeout(resumeTimeout);
      if (tickerFnRef.current) gsap.ticker.remove(tickerFnRef.current);
      window.removeEventListener("mousemove", moveHandler);
      window.removeEventListener("keydown", keyDownHandler);
      document.removeEventListener("mouseleave", windowLeaveHandler);
      document.removeEventListener("toggle", handleTopLayerToggle, true);
      window.removeEventListener("mouseover", enterHandler as EventListener);
      window.removeEventListener("scroll", scrollHandler);
      window.removeEventListener("mousedown", mouseDownHandler);
      window.removeEventListener("mouseup", mouseUpHandler);
      if (activeTarget) cleanupTarget(activeTarget);
      try {
        if (typeof cursor.hidePopover === "function" && cursor.matches(":popover-open")) {
          cursor.hidePopover();
        }
      } catch {
      }
      spinTl.current?.kill();
      document.body.classList.remove("custom-cursor-active");
      targetCornerPositionsRef.current = null;
      activeStrengthObj.current = 0;
    };
  }, [targetSelector, spinDuration, constants, hideDefaultCursor, enabled, hoverDuration, parallaxOn]);

  if (!enabled) {
    return null;
  }

  return (
    <div
      ref={cursorRef}
      popover="manual"
      aria-hidden="true"
      className="target-cursor-layer pointer-events-none z-[9999] opacity-0 transition-opacity duration-150"
      style={{ willChange: "transform" }}
    >
      <div
        ref={dotRef}
        className="absolute top-1/2 left-1/2 w-1 h-1 bg-white rounded-full -translate-x-1/2 -translate-y-1/2"
        style={{ willChange: "transform" }}
      />
      <div
        className="target-cursor-corner absolute top-1/2 left-1/2 w-3 h-3 border-[3px] border-white -translate-x-[150%] -translate-y-[150%] border-r-0 border-b-0"
        style={{ willChange: "transform" }}
      />
      <div
        className="target-cursor-corner absolute top-1/2 left-1/2 w-3 h-3 border-[3px] border-white translate-x-1/2 -translate-y-[150%] border-l-0 border-b-0"
        style={{ willChange: "transform" }}
      />
      <div
        className="target-cursor-corner absolute top-1/2 left-1/2 w-3 h-3 border-[3px] border-white translate-x-1/2 translate-y-1/2 border-l-0 border-t-0"
        style={{ willChange: "transform" }}
      />
      <div
        className="target-cursor-corner absolute top-1/2 left-1/2 w-3 h-3 border-[3px] border-white -translate-x-[150%] translate-y-1/2 border-r-0 border-t-0"
        style={{ willChange: "transform" }}
      />
    </div>
  );
};

export default TargetCursor;
