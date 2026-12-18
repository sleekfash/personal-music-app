"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

type EventPayload = {
  type: "error" | "page_view" | "perf";
  message?: string;
  source?: string;
  line?: number;
  path?: string;
  value?: number;
};

let lastErrorAt = 0;

function report(payload: EventPayload) {
  try {
    const clone = { ...payload, path: payload.path ?? (typeof window !== "undefined" ? window.location.pathname : undefined) };
    const body = JSON.stringify(clone);
    if (typeof window !== "undefined" && navigator.sendBeacon) {
      navigator.sendBeacon("/api/events", new Blob([body], { type: "application/json" }));
    } else {
      void fetch("/api/events", { method: "POST", body, headers: { "Content-Type": "application/json" }, keepalive: true }).catch(() => undefined);
    }
  } catch {
    // Never let monitoring break the app.
  }
}

/** Lightweight monitoring: client errors, page views, and load timing. */
export default function Monitoring() {
  const pathname = usePathname();

  useEffect(() => {
    function onError(event: ErrorEvent) {
      const now = Date.now();
      if (now - lastErrorAt < 1000) return;
      lastErrorAt = now;
      report({
        type: "error",
        message: event.message || "Unknown error",
        source: event.filename,
        line: event.lineno,
      });
    }
    function onRejection(event: PromiseRejectionEvent) {
      const now = Date.now();
      if (now - lastErrorAt < 1000) return;
      lastErrorAt = now;
      const reason = event.reason as { message?: string } | string | undefined;
      const message = typeof reason === "string" ? reason : reason?.message ?? "Unhandled promise rejection";
      report({ type: "error", message: `Unhandled rejection: ${message}` });
    }
    if (typeof window === "undefined") return;
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    report({
      type: "page_view",
      path: pathname,
      message: "page_view",
      value: nav ? Math.round(nav.domContentLoadedEventEnd) : undefined,
    });

    if (typeof PerformanceObserver === "undefined") return;
    let seen = false;
    let observer: PerformanceObserver | null = null;
    try {
      observer = new PerformanceObserver((list) => {
        if (seen) return;
        const entries = list.getEntries();
        const last = entries[entries.length - 1];
        if (last) {
          seen = true;
          report({ type: "perf", path: pathname, message: "lcp_ms", value: Math.round(last.startTime) });
          observer?.disconnect();
        }
      });
      observer.observe({ type: "largest-contentful-paint", buffered: true });
    } catch {
      // Browser does not support LCP. Skip it.
    }
    return () => observer?.disconnect();
  }, [pathname]);

  return null;
}
