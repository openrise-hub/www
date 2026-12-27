export const HERO_CAMERA_DISTANCE = 4.5;
export const HERO_CAMERA_FOV_DEG = 35;
export const HERO_VERTICAL_OPTICAL_OFFSET = 0.056;
export const HERO_OFFSCREEN_MARGIN_PX = 24;

export interface HeadlineFrustum {
  frustumW: number;
  frustumH: number;
}

export interface CompactHeadlineScrollInput {
  baseSlotCenterDocY: number;
  slotHeight: number;
  scrollY: number;
  viewHeight: number;
  frustumH: number;
  scale: number;
}

export interface CompactHeadlineScrollState {
  posY: number;
  opacity: number;
  visible: boolean;
}

export function computeHeadlineFrustum(
  viewWidth: number,
  viewHeight: number
): HeadlineFrustum {
  const safeWidth = Number.isFinite(viewWidth) && viewWidth > 0 ? viewWidth : 1;
  const safeHeight = Number.isFinite(viewHeight) && viewHeight > 0 ? viewHeight : 1;
  const frustumH =
    2 * Math.tan(((HERO_CAMERA_FOV_DEG * Math.PI) / 180) / 2) * HERO_CAMERA_DISTANCE;
  const frustumW = frustumH * (safeWidth / safeHeight);
  return { frustumW, frustumH };
}

export function computeHeadlineWorldY(
  slotCenterViewportY: number,
  viewHeight: number,
  frustumH: number,
  scale: number
): number {
  const safeViewHeight = Number.isFinite(viewHeight) && viewHeight > 0 ? viewHeight : 1;
  const safeFrustumH = Number.isFinite(frustumH) && frustumH > 0 ? frustumH : 1;
  const safeScale = Number.isFinite(scale) ? scale : 1;
  const safeCenterY = Number.isFinite(slotCenterViewportY)
    ? slotCenterViewportY
    : safeViewHeight / 2;
  const screenCenterY = safeViewHeight / 2;
  const offsetPixelsY = -(safeCenterY - screenCenterY);
  const posY = (offsetPixelsY / safeViewHeight) * safeFrustumH;
  return posY - HERO_VERTICAL_OPTICAL_OFFSET * safeScale;
}

export function computeCompactHeadlineScrollState({
  baseSlotCenterDocY,
  slotHeight,
  scrollY,
  viewHeight,
  frustumH,
  scale,
}: CompactHeadlineScrollInput): CompactHeadlineScrollState {
  const safeScrollY = Number.isFinite(scrollY) ? scrollY : 0;
  const safeSlotHeight = Number.isFinite(slotHeight) && slotHeight > 0 ? slotHeight : 0;
  const safeViewHeight = Number.isFinite(viewHeight) && viewHeight > 0 ? viewHeight : 1;
  const safeBaseCenter = Number.isFinite(baseSlotCenterDocY)
    ? baseSlotCenterDocY
    : safeViewHeight / 2;

  const currentCenterY = safeBaseCenter - safeScrollY;
  const currentTopY = currentCenterY - safeSlotHeight / 2;
  const currentBottomY = currentCenterY + safeSlotHeight / 2;

  const visible =
    currentBottomY > -HERO_OFFSCREEN_MARGIN_PX &&
    currentTopY < safeViewHeight + HERO_OFFSCREEN_MARGIN_PX;

  const posY = computeHeadlineWorldY(currentCenterY, safeViewHeight, frustumH, scale);
  const opacity = visible ? 1 : 0;

  return { posY, opacity, visible };
}
