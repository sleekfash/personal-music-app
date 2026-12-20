import Link from "next/link";
import Icon from "@/components/ui/Icon";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center justify-center px-6 py-24 text-center">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-12 w-12 text-zinc-600"><circle cx="12" cy="12" r="9" /><path d="M12 8h.01" /></svg>
      <h1 className="mt-6 text-2xl font-semibold text-white">Page not found</h1>
      <p className="mt-2 text-sm text-zinc-400">The page you are looking for does not exist.</p>
      <Link href="/" className="mt-6 inline-flex items-center gap-2 rounded-full bg-gradient-to-br from-violet-500 to-indigo-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 shadow-lg shadow-violet-500/30 transition hover:brightness-110 active:scale-[0.98]">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4"><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /></svg>
        Back to home
      </Link>
    </div>
  );
}
