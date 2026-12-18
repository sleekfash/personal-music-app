"use client";

import Link from "next/link";
import Cover from "@/components/ui/Cover";
import SongList from "@/components/songs/SongList";
import type { Album, Artist, Song } from "@/lib/types";

export default function ArtistView({ artist, albums, songs }: { artist: Artist; albums: Album[]; songs: Song[] }) {
  return (
    <div>
      <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-white/10 bg-[#09090d]/90 backdrop-blur-md px-4 py-2">
        <a href="/" className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/5 hover:bg-white/10 transition">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 text-zinc-500"><path d="M19 14l-7 7-7-7" /></svg>
        </a>
        <a href={`/artists/${artist.id}`} className="text-sm font-semibold text-white hover:underline">{artist.name}</a>
        <span className="ml-auto text-xs text-zinc-500">{songs.length} songs</span>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8">
        <div className="flex flex-wrap gap-8">
          <div className="flex items-center">
            <div
              className="relative block h-24 w-24 rounded-2xl overflow-hidden border border-white/10 shadow-xl"
              style={{ background: "linear-gradient(145deg, #1e1b4b 0%, #0b0a1e 100%)" }}
            >
              {albums[0]?.coverUrl ? (
                <img src={albums[0].coverUrl} alt={artist.name} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-white/10 text-zinc-400">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-10 w-10"><path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" /></svg>
                </div>
              )}
            </div>
            <div className="ml-4">
              <h1 className="text-3xl font-bold tracking-tight text-white">{artist.name}</h1>
              <p className="mt-1 text-sm text-zinc-400 max-w-sm">{artist.bio || `${artist.name} artist profile.`}</p>
            </div>
          </div>

          <div className="ml-auto flex gap-3">
            {albums.length ? (
              <Link href={`/albums/${albums[0]?.id}`} className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/[0.12] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:scale-[0.98]">
                <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4"><path d="m8 5v14l11-7z" /></svg>
                Play all
              </Link>
            ) : (
              <button type="button" disabled className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/[0.12] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40">
                <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4"><path d="m8 5v14l11-7z" /></svg>
                Play all
              </button>
            )}
            <button
              type="button"
              disabled={!albums.length}
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/[0.12] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4"><path d="M16 3h5v5" /><path d="M4 20 21 3" /><path d="M21 16v5h-5" /><path d="m15 15 6 6" /><path d="m4 4 5 5" /></svg>
              Shuffle
            </button>
          </div>
        </div>

        <section className="mt-10">
          <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.16em] text-zinc-400">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-violet-500/20 text-violet-300">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-3 w-3"><rect x="3" y="7" width="18" height="14" rx="2" /><path d="M8 7V4h8" /></svg>
            </span>
            Albums
          </h2>
          <div className="flex flex-wrap gap-2">
            {albums.map((album) => (
              <a key={album.id} href={`/albums/${album.id}`} className="group flex items-center gap-2 rounded-xl border border-white/5 bg-white/[0.04] px-3 py-2 transition hover:bg-white/[0.08] hover:text-white min-w-[10rem]">
                <Cover src={album.coverUrl} alt={album.title} sizes="48px" className="h-12 w-12 rounded-lg" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-white group-hover:text-violet-300">{album.title}</p>
                  <p className="text-xs text-zinc-400">{album.year}</p>
                </div>
              </a>
            ))}
          </div>
        </section>

        <section className="mt-10">
          <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.16em] text-zinc-400">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-violet-500/20 text-violet-300">
              <svg viewBox="0 0 24 24" fill="currentColor" className="h-3 w-3"><path d="m8 5v14l11-7z" /></svg>
            </span>
            Songs
          </h2>
          <SongList songs={songs} showAlbum />
        </section>
      </main>
    </div>
  );
}
