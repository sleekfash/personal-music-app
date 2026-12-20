"use client";

import Link from "next/link";
import Cover from "@/components/ui/Cover";
import Icon from "@/components/ui/Icon";
import { formatTime } from "@/lib/player";
import { usePlayer } from "@/store/player";

function controlClass(extra = "") {
  return `flex items-center justify-center rounded-full transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-400 disabled:cursor-not-allowed disabled:opacity-30 ${extra}`;
}

export default function PlayerBar() {
  const song = usePlayer((s) => s.queue[s.currentIndex] ?? null);
  const isPlaying = usePlayer((s) => s.isPlaying);
  const currentTime = usePlayer((s) => s.currentTime);
  const duration = usePlayer((s) => s.duration);
  const volume = usePlayer((s) => s.volume);
  const muted = usePlayer((s) => s.muted);
  const shuffle = usePlayer((s) => s.shuffle);
  const repeat = usePlayer((s) => s.repeat);
  const queueOpen = usePlayer((s) => s.queueOpen);
  const queueLength = usePlayer((s) => s.queue.length);
  const currentIndex = usePlayer((s) => s.currentIndex);

  const disabled = !song;
  const hasDuration = duration > 0;
  const progress = hasDuration ? Math.min(100, (currentTime / duration) * 100) : 0;
  const effectiveVolume = muted ? 0 : volume;
  const repeatLabel = repeat === "all" ? "Repeat all" : repeat === "one" ? "Repeat one" : "Repeat off";
  const repeatOn = repeat !== "off";

  return (
    <footer aria-label="Player" className={`fixed inset-x-0 bottom-16 z-40 border-t border-white/10 bg-zinc-950/85 backdrop-blur-xl md:bottom-0 ${queueOpen ? "md:right-96" : ""} transition-[right]`}>
      <div className="mx-auto grid max-w-[1500px] grid-cols-1 gap-1.5 px-4 py-2.5 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,1fr)] md:items-center md:gap-6 md:px-6 md:py-3">
        <div className="flex min-w-0 items-center gap-3">
          {song ? (
            <>
              <Link href={`/albums/${song.albumId}`} aria-label={`Open ${song.albumTitle}`} className="shrink-0 rounded-xl">
                <Cover src={song.coverUrl} alt={song.albumTitle} sizes="56px" className="h-11 w-11 rounded-xl shadow-lg md:h-14 md:w-14" />
              </Link>
              <div className="min-w-0 flex-1">
                <Link href={`/albums/${song.albumId}`} className="block truncate text-sm font-semibold text-white hover:underline">{song.title}</Link>
                <Link href={`/artists/${song.artistId}`} className="block truncate text-xs text-zinc-400 hover:text-white hover:underline">{song.artistName}</Link>
              </div>
            </>
          ) : (
            <p className="text-sm text-zinc-400">Pick a song to start</p>
          )}
          <button type="button" onClick={() => usePlayer.getState().toggleQueueOpen()} aria-label={`Open queue${queueLength ? `, ${queueLength} songs` : ""}`} aria-expanded={queueOpen} className={controlClass(`ml-auto h-9 w-9 md:hidden ${queueOpen ? "bg-violet-500/20 text-violet-300" : "text-zinc-300 hover:bg-white/10 hover:text-white"}`)}>
            <Icon name="queue" className="h-[18px] w-[18px]" />
          </button>
        </div>

        <div className="flex min-w-0 flex-col gap-1.5">
          <div className="flex items-center justify-center gap-1 sm:gap-2">
            <button type="button" onClick={() => usePlayer.getState().toggleShuffle()} aria-label={`Shuffle ${shuffle ? "on" : "off"}`} aria-pressed={shuffle} title="Shuffle (S)" className={controlClass(`h-9 w-9 ${shuffle ? "bg-violet-500/20 text-violet-300" : "text-zinc-400 hover:bg-white/10 hover:text-white"}`)}>
              <Icon name="shuffle" className="h-[18px] w-[18px]" />
            </button>
            <button type="button" onClick={() => usePlayer.getState().prev()} disabled={disabled} aria-label="Previous song" title="Previous (Shift + Left arrow)" className={controlClass("h-10 w-10 text-zinc-200 hover:bg-white/10 hover:text-white")}>
              <Icon name="prev" className="h-5 w-5" />
            </button>
            <button type="button" onClick={() => usePlayer.getState().togglePlay()} disabled={disabled} aria-label={isPlaying ? "Pause" : "Play"} title={isPlaying ? "Pause (Space)" : "Play (Space)"} className={controlClass("h-11 w-11 bg-gradient-to-br from-violet-500 to-indigo-500 text-white shadow-lg shadow-violet-500/30 hover:brightness-110 active:scale-95 disabled:shadow-none md:h-12 md:w-12")}>
              <Icon name={isPlaying ? "pause" : "play"} className={`h-5 w-5 ${isPlaying ? "" : "ml-0.5"}`} />
            </button>
            <button type="button" onClick={() => usePlayer.getState().next()} disabled={disabled} aria-label="Next song" title="Next (Shift + Right arrow)" className={controlClass("h-10 w-10 text-zinc-200 hover:bg-white/10 hover:text-white")}>
              <Icon name="next" className="h-5 w-5" />
            </button>
            <button type="button" onClick={() => usePlayer.getState().cycleRepeat()} aria-label={`${repeatLabel}. Cycle repeat mode`} title={`${repeatLabel} (R)`} className={controlClass(`relative h-9 w-9 ${repeatOn ? "bg-violet-500/20 text-violet-300" : "text-zinc-400 hover:bg-white/10 hover:text-white"}`)}>
              <Icon name={repeat === "one" ? "repeatOne" : "repeat"} className="h-[18px] w-[18px]" />
            </button>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <span className="w-9 text-right text-[11px] tabular-nums text-zinc-400 sm:w-10 sm:text-xs">{formatTime(currentTime)}</span>
            <input type="range" min={0} max={hasDuration ? duration : 0} step={0.1} value={hasDuration ? Math.min(currentTime, duration) : 0} onChange={(e) => usePlayer.getState().seek(Number(e.target.value))} disabled={disabled || !hasDuration} aria-label="Seek" aria-valuetext={`${formatTime(currentTime)} of ${formatTime(duration)}`} className="progress-range h-1.5 flex-1 cursor-pointer appearance-none rounded-full bg-white/10 disabled:cursor-not-allowed disabled:opacity-40" style={{ background: `linear-gradient(to right, #8b5cf6 0%, #a78bfa ${progress}%, rgba(255,255,255,0.12) ${progress}%)` }} />
            <span className="w-9 text-[11px] tabular-nums text-zinc-400 sm:w-10 sm:text-xs">{formatTime(duration)}</span>
          </div>
        </div>

        <div className="hidden items-center justify-end gap-2 md:flex">
          <button type="button" onClick={() => usePlayer.getState().toggleMute()} aria-label={muted ? "Unmute" : "Mute"} aria-pressed={muted} title="Mute (M)" className={controlClass("h-9 w-9 text-zinc-300 hover:bg-white/10 hover:text-white")}>
            <Icon name={muted || volume === 0 ? "volumeMute" : "volume"} className="h-[18px] w-[18px]" />
          </button>
          <input type="range" min={0} max={1} step={0.01} value={effectiveVolume} onChange={(e) => usePlayer.getState().setVolume(Number(e.target.value))} aria-label="Volume" aria-valuetext={`${Math.round(effectiveVolume * 100)} percent`} className="progress-range h-1 w-24 cursor-pointer appearance-none rounded-full bg-white/10" style={{ background: `linear-gradient(to right, #a78bfa 0%, #a78bfa ${effectiveVolume * 100}%, rgba(255,255,255,0.12) ${effectiveVolume * 100}%)` }} />
          <button type="button" onClick={() => usePlayer.getState().toggleQueueOpen()} aria-label={`Open queue${queueLength ? `, ${queueLength} songs` : ""}`} aria-expanded={queueOpen} title="Queue (Q)" className={controlClass(`relative ml-1 h-9 w-9 ${queueOpen ? "bg-violet-500/20 text-violet-300" : "text-zinc-300 hover:bg-white/10 hover:text-white"}`)}>
            <Icon name="queue" className="h-[18px] w-[18px]" />
            {queueLength > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-violet-500 px-1 text-[10px] font-semibold leading-none text-white">{currentIndex + 1}/{queueLength}</span>
            )}
          </button>
        </div>
      </div>
    </footer>
  );
}
