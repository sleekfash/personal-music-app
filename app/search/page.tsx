import { Suspense } from "react";
import SearchClient from "@/components/search/SearchClient";

export const metadata = { title: "Search", description: "Search songs, artists, and albums.", };
export const dynamic = "force-dynamic";

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="px-6 py-10 text-sm text-zinc-400">Loading search…</div>}>
      <SearchClient />
    </Suspense>
  );
}
