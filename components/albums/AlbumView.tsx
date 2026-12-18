"use client";

import Cover from "@/components/ui/Cover";
import SongList from "@/components/songs/SongList";
import type { Album, Artist, Song } from "@/lib/types";

export default function AlbumView({ album, artist, songs }: { album: Album; artist: Artist; songs: Song[] }) {
  return (
    <div>
      <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-white/10 bg-[#09090d]/90 backdrop-blur-md px-4 py-2">
        <a href="/" className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/5 hover:bg-white/10 transition">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 text-zinc-500"><path d="M19 14l-7 7-7-7" /></svg>
        </a>
        <a href={`/artists/${artist.id}`} className="text-sm font-medium text-white hover:underline">{artist.name}</a>
        <span className="ml-auto text-xs text-zinc-500">{songs.length} songs</span>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8">
        <div className="flex gap-6">
          <div className="relative block w-[260px] h-[260px] rounded-2xl overflow-hidden shadow-2xl shadow-black/50">
            {album.coverUrl ? (
              <img src={album.coverUrl} alt={`${album.title} cover`} className="h-full w-full object-cover" loading="eager" />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-violet-600/70 via-indigo-600/60 to-sky-500/50 text-white/70">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-16 w-16"><path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" /></svg>
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-violet-400">Album</p>
            <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl">{album.title}</h1>
            <p className="mt-2 text-base text-zinc-300">{artist.name}</p>
            <p className="mt-1 text-sm text-zinc-500">{album.genre}</p>
            <p className="mt-1 text-sm text-zinc-500">{album.year}</p>
          </div>
        </div>

        <section className="mt-10">
          <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.16em] text-zinc-400">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-violet-500/20 text-violet-300">
              <svg viewBox="0 0 24 24" fill="currentColor" className="h-3 w-3"><path d="m8 5v14l11-7z" /></svg>
            </span>
            Tracklist
          </h2>
          <SongList songs={songs} showAlbum={false} showIndex />
        </section>
      </main>
    </div>
  );
}
