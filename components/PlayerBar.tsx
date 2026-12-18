"use client";

import type { Song } from "@/data/songs";

type PlayerBarProps = {
  song: Song | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  onTogglePlay: () => void;
  onSeek: (time: number) => void;
  onPrev: () => void;
  onNext: () => void;
};

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export default function PlayerBar({
  song,
  isPlaying,
  currentTime,
  duration,
  onTogglePlay,
  onSeek,
  onPrev,
  onNext,
}: PlayerBarProps) {
  const hasDuration = duration > 0;
  const progress = hasDuration
    ? Math.min(100, (currentTime / duration) * 100)
    : 0;
  const disabled = !song;

  return (
    <footer className="fixed inset-x-0 bottom-0 z-10 border-t border-white/10 bg-zinc-950/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-5xl flex-col gap-3 px-5 py-4">
        <div className="flex items-center gap-4">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            {song ? (
              <>
                <div
                  className="h-12 w-12 shrink-0 rounded-xl shadow-lg"
                  style={{ backgroundColor: song.color }}
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-white">
                    {song.title}
                  </p>
                  <p className="truncate text-xs text-zinc-400">
                    {song.artist}
                  </p>
                </div>
              </>
            ) : (
              <p className="text-sm text-zinc-400">Pick a song to start</p>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onPrev}
              disabled={disabled}
              aria-label="Previous song"
              className="flex h-10 w-10 items-center justify-center rounded-full text-zinc-300 transition hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
                <path d="M6 5h2v14H6zM19 5v14l-10-7z" />
              </svg>
            </button>
            <button
              type="button"
              onClick={onTogglePlay}
              disabled={disabled}
              aria-label={isPlaying ? "Pause" : "Play"}
              className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-indigo-500 text-white shadow-lg shadow-violet-500/30 transition hover:brightness-110 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
            >
              {isPlaying ? (
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
                  <rect x="6" y="5" width="4" height="14" rx="1" />
                  <rect x="14" y="5" width="4" height="14" rx="1" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" className="ml-0.5 h-5 w-5" fill="currentColor" aria-hidden="true">
                  <path d="M8 5v14l11-7z" />
                </svg>
              )}
            </button>
            <button
              type="button"
              onClick={onNext}
              disabled={disabled}
              aria-label="Next song"
              className="flex h-10 w-10 items-center justify-center rounded-full text-zinc-300 transition hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
                <path d="M16 5h2v14h-2zM5 5l10 7-10 7z" />
              </svg>
            </button>
          </div>

          <div className="hidden flex-1 sm:block" />
        </div>

        <div className="flex items-center gap-3">
          <span className="w-10 text-right text-xs tabular-nums text-zinc-400">
            {formatTime(currentTime)}
          </span>
          <input
            type="range"
            min={0}
            max={hasDuration ? duration : 0}
            step={0.1}
            value={hasDuration ? Math.min(currentTime, duration) : 0}
            onChange={(e) => onSeek(Number(e.target.value))}
            disabled={disabled || !hasDuration}
            aria-label="Seek"
            className="progress-range h-1.5 flex-1 cursor-pointer appearance-none rounded-full bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
            style={{
              background: `linear-gradient(to right, #8b5cf6 0%, #a78bfa ${progress}%, rgba(255,255,255,0.12) ${progress}%)`,
            }}
          />
          <span className="w-10 text-xs tabular-nums text-zinc-400">
            {formatTime(duration)}
          </span>
        </div>
      </div>
    </footer>
  );
}
