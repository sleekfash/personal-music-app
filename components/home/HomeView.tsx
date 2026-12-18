"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCatalog } from "@/lib/useCatalog";
import { usePlayer } from "@/store/player";
import AlbumCard from "@/components/AlbumCard";
import SongList from "@/components/songs/SongList";
import Icon from "@/components/ui/Icon";

export default function HomeView() {
  const catalog = useCatalog();
  const router = useRouter();

  return (
    <div className="fade-up">
      <header className="mb-8">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-violet-400">Your library</p>
        <h1 className="bg-gradient-to-r from-white to-zinc-400 bg-clip-text text-4xl font-bold tracking-tight text-transparent sm:text-5xl">
          My Music
        </h1>
        <p className="mt-2 text-sm text-zinc-400">A personal catalog you can play, search, and save.</p>
      </header>

      <div className="flex flex-wrap gap-3 mb-8">
        <button
          type="button"
          onClick={() => usePlayer.getState().playQueue(catalog?.songs ?? [], 0)}
          className="inline-flex items-center gap-2 rounded-full bg-gradient-to-br from-violet-500 to-indigo-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 shadow-lg shadow-violet-500/30 transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:scale-[0.98]"
        >
          <Icon name="play" className="h-4 w-4" />
          Play all
        </button>
        <button
          type="button"
          onClick={() => usePlayer.getState().shuffleAll(catalog?.songs ?? [])}
          disabled={!catalog}
          className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/[0.10] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-30"
        >
          <Icon name="shuffle" className="h-4 w-4" />
          Shuffle
        </button>
        <p className="ml-auto self-center text-xs text-zinc-500 sm:text-sm">
          {catalog?.songs.length ?? 0} songs · {catalog?.albums.length ?? 0} albums · {catalog?.artists.length ?? 0} artists
        </p>
      </div>

      {catalog && (
        <>
          <section className="mb-12">
            <h2 className="mb-4 text-sm font-semibold uppercase tracking-[0.16em] text-zinc-400">Albums</h2>
            <div className="flex flex-wrap gap-2 sm:gap-3">
              {catalog!.albums.map((album) => (
                <AlbumCard key={album.id} album={album} />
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
                  <a key={artist.id} href={`/artists/${artist.id}`} className="group rounded-xl border border-white/5 bg-white/[0.04] px-3 py-2.5 transition hover:bg-white/[0.08] hover:text-white" aria-label={`Open artist ${artist.name}`}>
                    <div className="flex items-center gap-2">
                      {cover && (
                        <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg overflow-hidden bg-white/[0.06]">
                          <img src={cover} alt="" className="inline-block h-full w-full object-cover" loading="lazy" decoding="async" />
                        </span>
                      )}
                      <span className="text-sm font-semibold text-white group-hover:text-violet-300">{artist.name}</span>
                    </div>
                    <p className="text-[11px] text-zinc-500">{count} song{count === 1 ? "" : "s"}</p>
                  </a>
                );
              })}
            </div>
          </section>
        </>
      )}

      <div className="mt-8 flex flex-col items-center justify-center border-t border-white/5 pt-8">
        <Icon name="music" className="h-10 w-10 text-zinc-500" />
        <p className="mt-3 text-sm text-zinc-400">Your library</p>
      </div>
    </div>
  );
}
