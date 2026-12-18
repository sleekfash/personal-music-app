"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Icon from "@/components/ui/Icon";

export default function GlobalError({ error, reset }: { error: Error; reset: () => void }) {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window === "undefined") return;
    const body = JSON.stringify({
      type: "error",
      message: error?.message || "Application error",
      path: pathname,
    });
    try {
      if (navigator.sendBeacon) {
        navigator.sendBeacon("/api/events", new Blob([body], { type: "application/json" }));
      } else {
        void fetch("/api/events", { method: "POST", body, headers: { "Content-Type": "application/json" }, keepalive: true }).catch(() => undefined);
      }
    } catch {
      // Never let error reporting break the app.
    }
  }, [error, pathname]);

  return (
    <div className="mx-auto flex max-w-lg flex-col items-center justify-center px-6 py-24 text-center">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-12 w-12 text-rose-500/60">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v5" />
        <path d="M12 8h.01" />
      </svg>
      <h1 className="mt-6 text-2xl font-semibold text-white">Application error</h1>
      <p className="mt-2 text-sm text-zinc-400">The app encountered a fatal error and must reload.</p>
      <button onClick={reset} className="mt-6 inline-flex items-center gap-2 rounded-full bg-gradient-to-br from-violet-500 to-indigo-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 shadow-lg shadow-violet-500/30 transition hover:brightness-110 active:scale-[0.98]">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
          <path d="m1 4 7-4 7 4m0-7 7 4 7-4" />
          <path d="M7 4v5m7-5v5" />
        </svg>
        Reload
      </button>
    </div>
  );
}
