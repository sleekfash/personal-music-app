import type { RepeatMode, Song } from "@/lib/types";

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function shuffleArray<T>(items: T[], rng: () => number = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Shuffle the queue but keep the chosen song first. */
export function buildShuffleOrder(queue: Song[], startIndex: number, rng: () => number = Math.random): Song[] {
  const start = queue[startIndex];
  if (!start) return shuffleArray(queue, rng);
  const rest = queue.filter((_, index) => index !== startIndex);
  return [start, ...shuffleArray(rest, rng)];
}

/**
 * Index of the next song. Returns null when playback should stop
 * (repeat is off and the queue reached its end).
 */
export function nextIndex(current: number, length: number, repeat: RepeatMode): number | null {
  if (length <= 0) return null;
  if (repeat === "all") return (current + 1) % length;
  if (current + 1 < length) return current + 1;
  return null;
}

/**
 * Index of the previous song. Wraps to the end only when repeat is on.
 * Returns null when there is nowhere to go.
 */
export function prevIndex(current: number, length: number, repeat: RepeatMode): number | null {
  if (length <= 0) return null;
  if (current > 0) return current - 1;
  return repeat === "all" ? length - 1 : null;
}

export function nextRepeatMode(mode: RepeatMode): RepeatMode {
  if (mode === "all") return "one";
  if (mode === "one") return "off";
  return "all";
}

export function totalDuration(songs: Song[]): number {
  return songs.reduce((sum, song) => sum + (Number.isFinite(song.durationSec) ? song.durationSec : 0), 0);
}
