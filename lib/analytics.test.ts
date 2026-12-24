import { afterEach, describe, expect, it, vi } from "vitest";
import {
  MAX_QUEUED_EVENTS,
  captureEvent,
  capturePageview,
  initAnalytics,
  resetAnalyticsForTest,
  type AnalyticsClient,
} from "./analytics";

function createMockClient() {
  return {
    init: vi.fn(),
    capture: vi.fn(),
  } satisfies AnalyticsClient;
}

describe("analytics", () => {
  afterEach(() => {
    resetAnalyticsForTest();
  });

  it("is a complete no-op with zero loader calls when key is unset", async () => {
    const loader = vi.fn(async () => ({ default: createMockClient() }));

    await initAnalytics({ key: "", host: "https://us.posthog.com", loader });
    captureEvent("test_event", { ok: true }, { key: "" });
    capturePageview("https://openrise.tech/", { key: "" });

    expect(loader).not.toHaveBeenCalled();
  });

  it("loads posthog-js once idempotently and initializes with hardened options", async () => {
    const client = createMockClient();
    const loader = vi.fn(async () => ({ default: client }));

    await Promise.all([
      initAnalytics({ key: "phc_test_key", host: "https://eu.posthog.com", loader }),
      initAnalytics({ key: "phc_test_key", host: "https://eu.posthog.com", loader }),
    ]);
    await initAnalytics({ key: "phc_test_key", host: "https://eu.posthog.com", loader });

    expect(loader).toHaveBeenCalledTimes(1);
    expect(client.init).toHaveBeenCalledTimes(1);
    expect(client.init).toHaveBeenCalledWith("phc_test_key", {
      api_host: "/ingest",
      ui_host: "https://eu.posthog.com",
      person_profiles: "identified_only",
      capture_pageview: false,
      session_recording: {
        maskAllInputs: true,
      },
    });
  });

  it("queues up to MAX_QUEUED_EVENTS pre-init events and flushes them on init", async () => {
    const client = createMockClient();
    const loader = vi.fn(async () => ({ default: client }));
    const totalAttempted = MAX_QUEUED_EVENTS + 5;

    for (let i = 0; i < totalAttempted; i++) {
      captureEvent(`evt_${i}`, { index: i }, { key: "phc_test_key" });
    }
    capturePageview("https://openrise.tech/about", { key: "phc_test_key" });

    expect(client.capture).not.toHaveBeenCalled();

    await initAnalytics({ key: "phc_test_key", host: "https://us.posthog.com", loader });

    expect(MAX_QUEUED_EVENTS).toBe(20);
    expect(client.capture).toHaveBeenCalledTimes(MAX_QUEUED_EVENTS);

    captureEvent("after_init", { ready: true }, { key: "phc_test_key" });
    expect(client.capture).toHaveBeenCalledTimes(MAX_QUEUED_EVENTS + 1);
    expect(client.capture).toHaveBeenLastCalledWith("after_init", { ready: true });
  });

  it("fails open silently when loader rejects or capture throws", async () => {
    const failingLoader = vi.fn(async () => {
      throw new Error("chunk load failed");
    });

    await expect(
      initAnalytics({ key: "phc_test_key", loader: failingLoader })
    ).resolves.toBeUndefined();

    resetAnalyticsForTest();

    const throwingClient: AnalyticsClient = {
      init: vi.fn(),
      capture: vi.fn(() => {
        throw new Error("capture failed");
      }),
    };
    await initAnalytics({
      key: "phc_test_key",
      loader: async () => ({ default: throwingClient }),
    });

    expect(() =>
      captureEvent("boom", undefined, { key: "phc_test_key" })
    ).not.toThrow();
    expect(() =>
      capturePageview("https://openrise.tech/", { key: "phc_test_key" })
    ).not.toThrow();
  });
});
