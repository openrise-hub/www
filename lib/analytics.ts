export type AnalyticsProperties = Record<
  string,
  string | number | boolean | null | undefined
>;

export interface AnalyticsClient {
  init: (
    key: string,
    options: {
      api_host: string;
      ui_host: string;
      person_profiles: "identified_only";
      capture_pageview: boolean;
      session_recording: {
        maskAllInputs: boolean;
      };
    }
  ) => void;
  capture: (event: string, properties?: AnalyticsProperties) => void;
}

export interface AnalyticsOptions {
  key?: string;
  host?: string;
  loader?: () => Promise<{ default: AnalyticsClient }>;
}

interface QueuedEvent {
  event: string;
  properties?: AnalyticsProperties;
}

export const MAX_QUEUED_EVENTS = 20;

const DEFAULT_HOST = "https://us.posthog.com";

let clientInstance: AnalyticsClient | null = null;
let loadPromise: Promise<void> | null = null;
let pendingQueue: QueuedEvent[] = [];

function resolveKey(override?: string): string {
  if (override !== undefined) return override;
  return process.env.NEXT_PUBLIC_POSTHOG_KEY ?? "";
}

function resolveHost(override?: string): string {
  if (override !== undefined) return override;
  return process.env.NEXT_PUBLIC_POSTHOG_HOST || DEFAULT_HOST;
}

function enqueueEvent(event: string, properties?: AnalyticsProperties): void {
  if (pendingQueue.length >= MAX_QUEUED_EVENTS) {
    return;
  }
  pendingQueue.push({ event, properties });
}

function flushQueue(client: AnalyticsClient): void {
  const events = pendingQueue;
  pendingQueue = [];
  for (const item of events) {
    try {
      client.capture(item.event, item.properties);
    } catch {
      continue;
    }
  }
}

export function initAnalytics(options: AnalyticsOptions = {}): Promise<void> {
  const key = resolveKey(options.key);
  if (!key) {
    return Promise.resolve();
  }
  if (clientInstance) {
    return Promise.resolve();
  }
  if (loadPromise) {
    return loadPromise;
  }

  const host = resolveHost(options.host);
  const loader = options.loader ?? (() => import("posthog-js"));

  loadPromise = loader()
    .then((mod) => {
      const client = mod.default;
      client.init(key, {
        api_host: "/ingest",
        ui_host: host,
        person_profiles: "identified_only",
        capture_pageview: false,
        session_recording: {
          maskAllInputs: true,
        },
      });
      clientInstance = client;
      flushQueue(client);
    })
    .catch(() => {
      pendingQueue = [];
      loadPromise = null;
    });

  return loadPromise;
}

export function captureEvent(
  event: string,
  properties?: AnalyticsProperties,
  options: Pick<AnalyticsOptions, "key"> = {}
): void {
  const key = resolveKey(options.key);
  if (!key) return;
  if (!clientInstance) {
    enqueueEvent(event, properties);
    return;
  }
  try {
    clientInstance.capture(event, properties);
  } catch {
    return;
  }
}

export function capturePageview(
  currentUrl: string,
  options: Pick<AnalyticsOptions, "key"> = {}
): void {
  captureEvent("$pageview", { $current_url: currentUrl }, options);
}

export function resetAnalyticsForTest(): void {
  clientInstance = null;
  loadPromise = null;
  pendingQueue = [];
}
