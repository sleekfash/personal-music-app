"use client";

export default function Loading() {
  return (
    <div className="flex h-full items-center justify-center">
      <div role="status" aria-label="Loading" className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.05] px-6 py-8 text-center">
        <span className="h-10 w-10 animate-spin rounded-full border-2 border-zinc-700 border-t-violet-500" />
        <span className="text-sm text-zinc-400">Loading music…</span>
      </div>
    </div>
  );
}
