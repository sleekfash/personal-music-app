"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCatalog } from "@/lib/useCatalog";
import { usePlayer } from "@/store/player";
import Cover from "@/components/ui/Cover";
import Icon from "@/components/ui/Icon";
import SongList from "@/components/songs/SongList";
import type { Catalog } from "@/lib/types";
import React from "react";

export default function SearchClient() {
  const catalog = useCatalog();
  return (
    <div className="fade-up">
      <header className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-white">Search</h1>
        <p className="mt-2 text-sm text-zinc-400">Find songs, artists, and albums in your library.</p>
      </header>

      <div className="mx-auto max-w-5xl px-4 py-6">
        {catalog && (
          <>
            <section className="mb-12">
              <h2 className="mb-4 text-sm font-semibold uppercase tracking-[0.16em] text-zinc-400">Albums</h2>
              <div className="flex flex-wrap gap-2 sm:gap-3">
                {catalog!.albums.map((album) => (
                  <Link key={album.id} href={`/albums/${album.id}`} className="group block rounded-2xl p-2 transition hover:bg-white/[0.05] focus-visible:bg-white/[0.05]">
                    <Cover src={album.coverUrl} alt={`${album.title} cover`} sizes="(max-width: 768px) 40vw, 200px" className="aspect-square w-full rounded-xl shadow-lg shadow-black/40 transition duration-300 group-hover:scale-[1.02] group-hover:shadow-xl" />
                    <p className="mt-3 truncate text-sm font-semibold text-white">{album.title}</p>
                    <p className="truncate text-xs text-zinc-400">{album.artistName}</p>
                  </Link>
                ))}
              </div>
            </section>

            <section className="mb-12">
              <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.16em] text-zinc-400">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-violet-500/20 text-violet-300">
                  <Icon name="music" className="h-3 w-3" />
                </span>
                All songs
              </h2>
              <SongList songs={catalog!.songs} showAlbum />
            </section>

            <section className="mb-8">
              <h2 className="mb-4 text-sm font-semibold uppercase tracking-[0.16em] text-zinc-400">Artists</h2>
              <div className="flex flex-wrap gap-2">
                {catalog!.artists.map((artist) => {
                  const count = catalog!.songs.filter((s) => s.artistId === artist.id).length;
                  const cover = catalog!.albums.find((a) => a.artistId === artist.id)?.coverUrl;
                  return (
                    <Link key={artist.id} href={`/artists/${artist.id}`} className="group rounded-xl border border-white/5 bg-white/[0.04] px-3 py-2.5 transition hover:bg-white/[0.08] hover:text-white" aria-label={`Open artist ${artist.name}`}>
                      <div className="flex items-center gap-2">
                        {cover && (
                          <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg overflow-hidden bg-white/[0.06]">
                            <img src={cover} alt="" className="inline-block h-full w-full object-cover" loading="lazy" decoding="async" />
                          </span>
                        )}
                        <span className="text-sm font-semibold text-white group-hover:text-violet-300">{artist.name}</span>
                      </div>
                      <p className="text-[11px] text-zinc-500">{count} song{count === 1 ? "" : "s"}</p>
                    </Link>
                  );
                })}
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
