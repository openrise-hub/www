export interface RingSyncData {
  cx: number;
  cy: number;
  rOuter: number;
  rMiddle: number;
  rInner: number;
}

type SyncCallback = (data: RingSyncData) => void;
const subscribers = new Set<SyncCallback>();
const MIN_DELTA_PX = 0.5;

let lastData: RingSyncData = {
  cx: typeof window !== "undefined" ? window.innerWidth / 2 : 720,
  cy: typeof window !== "undefined" ? window.innerHeight / 2 : 380,
  rOuter: 500,
  rMiddle: 380,
  rInner: 240,
};

function isFiniteRingData(data: RingSyncData): boolean {
  return (
    Number.isFinite(data.cx) &&
    Number.isFinite(data.cy) &&
    Number.isFinite(data.rOuter) &&
    Number.isFinite(data.rMiddle) &&
    Number.isFinite(data.rInner)
  );
}

export function subscribeRingSync(fn: SyncCallback): () => void {
  subscribers.add(fn);
  fn(lastData);
  return () => {
    subscribers.delete(fn);
  };
}

export function emitRingSync(data: RingSyncData): void {
  if (!isFiniteRingData(data)) return;

  const maxDelta = Math.max(
    Math.abs(data.cx - lastData.cx),
    Math.abs(data.cy - lastData.cy),
    Math.abs(data.rOuter - lastData.rOuter),
    Math.abs(data.rMiddle - lastData.rMiddle),
    Math.abs(data.rInner - lastData.rInner)
  );

  if (maxDelta < MIN_DELTA_PX) return;

  lastData = data;
  subscribers.forEach((fn) => fn(data));
}
