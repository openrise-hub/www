export interface CursorPoint {
  x: number;
  y: number;
}

export interface CursorTargetRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export function computeCornerTargets(
  rect: CursorTargetRect,
  borderWidth: number,
  cornerSize: number
): CursorPoint[] {
  return [
    { x: rect.left - borderWidth, y: rect.top - borderWidth },
    { x: rect.right + borderWidth - cornerSize, y: rect.top - borderWidth },
    { x: rect.right + borderWidth - cornerSize, y: rect.bottom + borderWidth - cornerSize },
    { x: rect.left - borderWidth, y: rect.bottom + borderWidth - cornerSize },
  ];
}

export function computeRestingCornerOffsets(cornerSize: number): CursorPoint[] {
  return [
    { x: -cornerSize * 1.5, y: -cornerSize * 1.5 },
    { x: cornerSize * 0.5, y: -cornerSize * 1.5 },
    { x: cornerSize * 0.5, y: cornerSize * 0.5 },
    { x: -cornerSize * 1.5, y: cornerSize * 0.5 },
  ];
}

export function lerpCornerOffsets(
  current: readonly CursorPoint[],
  targets: readonly CursorPoint[],
  cursorX: number,
  cursorY: number,
  strength: number
): CursorPoint[] {
  const safeStrength = Number.isFinite(strength)
    ? Math.max(0, Math.min(1, strength))
    : 0;

  return current.map((point, index) => {
    const target = targets[index];
    if (!target) {
      return { x: point.x, y: point.y };
    }
    const targetX = target.x - cursorX;
    const targetY = target.y - cursorY;
    return {
      x: point.x + (targetX - point.x) * safeStrength,
      y: point.y + (targetY - point.y) * safeStrength,
    };
  });
}

export function shouldPromoteCursorForToggle(event: Event, cursorEl: Element): boolean {
  if (event.target === cursorEl) return false;
  return (event as { newState?: string }).newState === "open";
}

export function isTargetBlockedByInert(target: Element | null): boolean {
  if (!target || typeof target.closest !== "function") return false;
  return Boolean(target.closest("[inert]"));
}
