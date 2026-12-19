"use client";

import { useCallback } from "react";
import Link from "next/link";
import Icon from "@/components/ui/Icon";
import Cover from "@/components/ui/Cover";
import SongMenu from "@/components/songs/SongMenu";
import { usePlayer } from "@/store/player";
import { formatTime } from "@/lib/player";
import type { Song } from "@/lib/types";

export default function SongList({ songs, showAlbum, showIndex, showCover, playlistId, onMove, onRemove }: { songs: Song[]; showAlbum?: boolean; showIndex?: boolean; showCover?: boolean; playlistId?: string; onMove?: (index: number, dir: -1 | 1) => void; onRemove?: (songId: string) => void }) {
  const playAll = usePlayer.getState().playQueue;
  const queue = usePlayer((s) => s.queue);
  const currentIndex = usePlayer((s) => s.currentIndex);
  const isPlaying = usePlayer((s) => s.isPlaying);
  const activeId = queue[currentIndex]?.id;

  if (songs.length === 0) {
    return <p className="rounded-2xl border border-white/5 bg-white/[0.03] p-6 text-center text-sm text-zinc-400">No songs here yet.</p>;
  }

  return (
    <ul className="flex flex-col">
      {songs.map((song, index) => {
        const active = activeId === song.id;
        const playing = active && isPlaying;
        return (
          <li key={`${song.id}-${playlistId ?? "list"}-${index}`} className={`group flex items-center gap-2 rounded-xl px-2 py-1.5 transition sm:gap-3 sm:px-3 ${active ? "bg-white/[0.07]" : "hover:bg-white/[0.04]"}`}>
            {showIndex && (
              <span className="flex w-5 shrink-0 items-center justify-center text-xs tabular-nums text-zinc-500">
                {playing ? (
                  <span className="equalizer flex h-3.5 items-end gap-[2px]">
                    <span />
                    <span />
                    <span />
                  </span>
                ) : (
                  song.trackNo || index + 1
                )}
              </span>
            )}

            <button type="button" onClick={() => { const state = usePlayer.getState(); if (state.queue[state.currentIndex]?.id === song.id) { state.togglePlay(); } else { playAll(songs, index); } }} aria-label={`Play ${song.title} by ${song.artistName}`} className="flex min-w-0 flex-1 items-center gap-3 rounded-lg py-1 text-left focus-visible:outline-2 focus-visible:outline-violet-400">
              {showCover && (
                <span className="relative block h-11 w-11 shrink-0">
                  <Cover src={song.coverUrl} alt={song.title} sizes="44px" className="h-11 w-11 rounded-lg" />
                  {playing && (
                    <span className="absolute inset-0 flex items-center justify-center rounded-lg bg-black/45">
                      <span className="equalizer flex h-4 items-end gap-[3px]">
                        <span />
                        <span />
                        <span />
                      </span>
                    </span>
                  )}
                </span>
              )}
              <span className="flex min-w-0 flex-1 flex-col">
                <span className={`truncate text-sm font-medium ${active ? "text-violet-300" : "text-white"}`}>{song.title}</span>
                <span className="truncate text-xs text-zinc-400">{song.artistName}</span>
              </span>
            </button>

            {showAlbum && (
              <Link href={`/albums/${song.albumId}`} className="hidden w-44 shrink-0 truncate text-sm text-zinc-400 transition hover:text-white hover:underline lg:block">
                {song.albumTitle}
              </Link>
            )}

            <span className="w-10 shrink-0 text-right text-xs tabular-nums text-zinc-500">{formatTime(song.durationSec)}</span>

            {onMove && (
              <span className="flex shrink-0 flex-col">
                <button type="button" aria-label={`Move ${song.title} up`} disabled={index === 0} onClick={() => onMove(index, -1)} className="flex h-4 w-7 items-center justify-center rounded text-zinc-400 hover:text-white disabled:opacity-25">
                  <Icon name="up" className="h-3.5 w-3.5" />
                </button>
                <button type="button" aria-label={`Move ${song.title} down`} disabled={index === songs.length - 1} onClick={() => onMove(index, 1)} className="flex h-4 w-7 items-center justify-center rounded text-zinc-400 hover:text-white disabled:opacity-25">
                  <Icon name="down" className="h-3.5 w-3.5" />
                </button>
              </span>
            )}

            {onRemove && (
              <button type="button" aria-label={`Remove ${song.title} from playlist`} onClick={() => onRemove(song.id)} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-zinc-400 transition hover:bg-white/10 hover:text-rose-300 focus-visible:outline-2 focus-visible:outline-violet-400">
                <Icon name="close" className="h-4 w-4" />
              </button>
            )}

            <SongMenu song={song} />
          </li>
        );
      })}
    </ul>
  );
}
