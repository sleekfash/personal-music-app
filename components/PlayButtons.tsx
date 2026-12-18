"use client";

import Icon from "@/components/ui/Icon";
import { usePlayer } from "@/store/player";
import type { Song } from "@/lib/types";

/** Play and shuffle buttons for an album, artist, or playlist. */
export default function PlayButtons({ songs }: { songs: Song[] }) {
  const disabled = songs.length === 0;
  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        disabled={disabled}
        onClick={() => usePlayer.getState().playQueue(songs, 0)}
        className="inline-flex items-center gap-2 rounded-full bg-[var(--accent,#8b5cf6)] px-5 py-2.5 text-sm font-semibold text-zinc-950 shadow-lg transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Icon name="play" className="h-4 w-4" />
        Play
      </button>
      <button
        type="button"
        disabled={disabled}
        onClick={() => usePlayer.getState().shuffleAll(songs)}
        className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/[0.12] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Icon name="shuffle" className="h-4 w-4" />
        Shuffle
      </button>
    </div>
  );
}
