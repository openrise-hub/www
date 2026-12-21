'use client';

import { useEffect, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import posthog from "posthog-js";

const POSTHOG_KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const POSTHOG_HOST = process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.posthog.com";

let initialized = false;

export function captureEvent(
  event: string,
  properties?: Record<string, string | number | boolean | null | undefined>
): void {
  if (!POSTHOG_KEY || !initialized) return;
  try {
    posthog.capture(event, properties);
  } catch {
    return;
  }
}

export default function PostHogProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  useEffect(() => {
    if (!POSTHOG_KEY || initialized) return;
    try {
      posthog.init(POSTHOG_KEY, {
        api_host: "/ingest",
        ui_host: POSTHOG_HOST,
        person_profiles: "identified_only",
        capture_pageview: false,
        session_recording: {
          maskAllInputs: true,
        },
      });
      initialized = true;
    } catch {
      return;
    }
  }, []);

  useEffect(() => {
    if (!POSTHOG_KEY || !initialized || !pathname) return;
    try {
      posthog.capture("$pageview", {
        $current_url: window.location.href,
      });
    } catch {
      return;
    }
  }, [pathname]);

  return children;
}
