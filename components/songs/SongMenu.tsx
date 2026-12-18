"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Icon from "@/components/ui/Icon";
import { usePlayer } from "@/store/player";
import type { Song } from "@/lib/types";

export default function SongMenu({ song }: { song: Song }) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    const onPointer = (e: PointerEvent) => { if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(null), 2500);
    return () => window.clearTimeout(timer);
  }, [message]);

  return (
    <div className="relative" ref={menuRef}>
      <button type="button" aria-label={`More options for ${song.title}`} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="flex h-8 w-8 items-center justify-center rounded-full text-zinc-400 transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-violet-400">
        <Icon name="more" className="h-4 w-4" />
      </button>

      {open && (
        <div role="menu" className="absolute right-0 top-full z-40 mt-1 w-60 rounded-2xl border border-white/10 bg-zinc-950/95 p-1.5 shadow-2xl shadow-black/60 backdrop-blur-xl">
          <button type="button" role="menuitem" onClick={() => { usePlayer.getState().addToQueue(song); setMessage("Added to queue"); }} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-zinc-200 transition hover:bg-white/10 focus-visible:bg-white/10">
            <Icon name="queue" className="h-4 w-4 text-zinc-400" />
            Add to queue
          </button>
          <Link href={`/albums/${song.albumId}`} role="menuitem" onClick={() => setOpen(false)} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-zinc-200 transition hover:bg-white/10 focus-visible:bg-white/10">
            <Icon name="music" className="h-4 w-4 text-zinc-400" />
            Go to album
          </Link>
          <Link href={`/artists/${song.artistId}`} role="menuitem" onClick={() => setOpen(false)} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-zinc-200 transition hover:bg-white/10 focus-visible:bg-white/10">
            <Icon name="info" className="h-4 w-4 text-zinc-400" />
            Go to artist
          </Link>

          <div className="my-1.5 border-t border-white/10" />
          <p className="px-3 pb-1 pt-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">Add to playlist</p>
          <Link href="/library" onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2 text-sm text-violet-300 hover:bg-white/10">Create a playlist first</Link>

          {message && (
            <p className="mx-1 mt-1.5 flex items-center gap-1.5 rounded-lg bg-emerald-500/15 px-3 py-2 text-xs font-medium text-emerald-300" role="status">
              <Icon name="check" className="h-3.5 w-3.5" />
              {message}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
