import { Suspense } from "react";
import HomeView from "@/components/home/HomeView";

export const dynamic = "force-dynamic";

export default function Home() {
  return (
    <Suspense fallback={<div aria-busy="true" className="px-6 py-10 text-sm text-zinc-400">Loading catalog…</div>}>
      <HomeView />
    </Suspense>
  );
}
