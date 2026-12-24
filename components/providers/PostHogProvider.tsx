'use client';

import { useEffect, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { captureEvent, capturePageview, initAnalytics } from "@/lib/analytics";

export { captureEvent };

export default function PostHogProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_POSTHOG_KEY) return;

    const start = () => {
      void initAnalytics();
    };

    if (typeof window.requestIdleCallback === "function") {
      const idleId = window.requestIdleCallback(start, { timeout: 2000 });
      return () => {
        window.cancelIdleCallback(idleId);
      };
    }

    const timerId = window.setTimeout(start, 1200);
    return () => {
      window.clearTimeout(timerId);
    };
  }, []);

  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_POSTHOG_KEY || !pathname) return;
    capturePageview(window.location.href);
  }, [pathname]);

  return children;
}
