import LibraryView from "@/components/library/LibraryView";

export const metadata = { title: "Library", description: "Your playlists.", };
export const dynamic = "force-dynamic";

export default function LibraryPage() {
  return (
    <div className="fade-up">
      <header className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-white">Library</h1>
        <p className="mt-2 text-sm text-zinc-400">Your playlists and saved music. Playlists are saved for this browser.</p>
      </header>
      <LibraryView />
    </div>
  );
}
