export const metadata = { title: "Offline", };
export const dynamic = "force-dynamic";

export default function OfflinePage() {
  return (
    <div className="flex h-screen flex-col items-center justify-center px-6 text-center">
      <span className="h-12 w-12 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-500 text-white shadow-lg shadow-violet-500/30 flex items-center justify-center">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="h-[22px] w-[22px]">
          <path d="M2 22 7 12l10-2-5 10 12 2-7 7z" />
        </svg>
      </span>
      <h1 className="mt-6 text-xl font-semibold text-white">You are offline</h1>
      <p className="mt-2 text-sm text-zinc-400 max-w-sm">The app shell and your cached covers are still available. Reconnect to search and play new songs.</p>
      <a href="/" className="mt-6 inline-flex items-center gap-2 rounded-full bg-violet-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 shadow-lg shadow-violet-500/30 transition hover:brightness-110 active:scale-[0.98]">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="h-4 w-4">
          <path d="m1 4 7-4 7 4m0-7 7 4 7-4" />
          <path d="M7 4v5m7-5v5" />
        </svg>
        Try again
      </a>
    </div>
  );
}
