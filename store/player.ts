"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { RepeatMode, Song } from "@/lib/types";

let audioEl: HTMLAudioElement | null = null;

export function registerAudio(el: HTMLAudioElement | null) {
  audioEl = el;
}

export const usePlayer = create<{
  queue: Song[];
  originalQueue: Song[];
  currentIndex: number;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  muted: boolean;
  shuffle: boolean;
  repeat: "off" | "all" | "one";
  queueOpen: boolean;
  nonce: number;
  error: string | null;
  playQueue: (songs: Song[], startIndex?: number) => void;
  shuffleAll: (songs: Song[]) => void;
  playAt: (index: number) => void;
  togglePlay: () => void;
  next: (auto?: boolean) => void;
  prev: () => void;
  seek: (time: number) => void;
  setVolume: (value: number) => void;
  toggleMute: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  addToQueue: (song: Song) => void;
  removeFromQueue: (index: number) => void;
  moveQueueItem: (index: number, dir: -1 | 1) => void;
  clearQueue: () => void;
  setQueueOpen: (open: boolean) => void;
  toggleQueueOpen: () => void;
  setPlaying: (playing: boolean) => void;
  setTime: (time: number) => void;
  setDuration: (duration: number) => void;
  setError: (message: string | null) => void;
  handleEnded: () => void;
}>()(
  persist(
    (set, get) => ({
      queue: [],
      originalQueue: [],
      currentIndex: 0,
      isPlaying: false,
      currentTime: 0,
      duration: 0,
      volume: 0.8,
      muted: false,
      shuffle: false,
      repeat: "all",
      queueOpen: false,
      nonce: 0,
      error: null,
      playQueue: (songs, startIndex = 0) => {
        const start = Math.max(0, Math.min(startIndex ?? 0, songs.length - 1));
        set({ queue: [...songs], originalQueue: [...songs], currentIndex: start, isPlaying: true, error: null, nonce: get().nonce + 1 });
      },
      shuffleAll: (songs) => {
        set({ shuffle: true, queue: songs.sort(() => Math.random() - 0.5), isPlaying: true, error: null, nonce: get().nonce + 1 });
      },
      playAt: (index) => {
        const { queue, currentIndex, nonce } = get();
        if (index < 0 || index >= queue.length) return;
        if (index === currentIndex) {
          const audio = audioEl;
          if (audio) {
            if (audio.paused) {
              audio.play().catch(() => set({ isPlaying: false, error: "Could not play this song." }));
            }
            return;
          }
          return;
        }
        set({ currentIndex: index, isPlaying: true, error: null, nonce: nonce + 1 });
      },
      togglePlay: () => {
        const audio = audioEl;
        if (!audio) return;
        if (!get().isPlaying || get().error === "Could not play this song.") {
          if (get().error) {
            audio.src = audio.currentSrc ?? audio.src;
            audio.load();
          }
          audio.play().catch(() => set({ isPlaying: false, error: "Could not play this song." }));
        } else {
          audio.pause();
        }
      },
      next: (auto = false) => {
        const { queue, currentIndex, repeat, nonce } = get();
        if (!queue.length) return;
        if (auto && repeat === "one") {
          set({ nonce: nonce + 1 });
          return;
        }
        const idx = currentIndex + 1 < queue.length ? currentIndex + 1 : repeat === "all" ? 0 : null;
        if (idx === null) {
          audioEl?.pause();
          set({ isPlaying: false });
          return;
        }
        set({ currentIndex: idx, isPlaying: true, error: null, nonce: nonce + 1 });
      },
      prev: () => {
        const { queue, currentIndex, repeat, currentTime, nonce } = get();
        if (!queue.length) return;
        if (currentTime > 3) {
          get().seek(0);
          return;
        }
        const idx = currentIndex > 0 ? currentIndex - 1 : repeat === "all" ? queue.length - 1 : null;
        if (idx === null) {
          get().seek(0);
          return;
        }
        set({ currentIndex: idx, isPlaying: true, error: null, nonce: nonce + 1 });
      },
      seek: (time) => {
        const { duration, currentIndex, queue } = get();
        if (!queue[currentIndex]) return;
        const max = duration > 0 ? duration : time;
        const clamped = Math.min(Math.max(time, 0), max);
        if (audioEl) audioEl.currentTime = clamped;
        set({ currentTime: clamped });
      },
      setVolume: (value) => {
        const volume = Math.min(Math.max(value, 0), 1);
        set({ volume, muted: volume === 0 ? get().muted : false });
        if (audioEl) audioEl.volume = volume;
      },
      toggleMute: () => set({ muted: !get().muted }),
      toggleShuffle: () => {
        const { shuffle, queue, currentIndex } = get();
        const current = queue[currentIndex];
        if (!current) {
          set({ shuffle: !shuffle });
          return;
        }
        if (!shuffle) {
          const base = [...queue].sort(() => Math.random() - 0.5);
          set({ shuffle: true, queue: [current, ...base.filter((s) => s.id !== current.id)].sort(() => Math.random() - 0.5), currentIndex: 0 });
        } else {
          const base = [...queue].sort(() => Math.random() - 0.5);
          const idx = base.findIndex((s) => s.id === current.id);
          set({ shuffle: false, queue: base, currentIndex: idx >= 0 ? idx : 0 });
        }
      },
      cycleRepeat: () => {
        const r = get().repeat;
        set({ repeat: r === "all" ? "one" : r === "one" ? "off" : "all" });
      },
      addToQueue: (song) => {
        if (!get().queue.length) {
          set({ queue: [song], originalQueue: [song], currentIndex: 0 });
          return;
        }
        set({ queue: [...get().queue, song] });
      },
      removeFromQueue: (index) => {
        const { queue, originalQueue, currentIndex, nonce } = get();
        const removed = queue[index];
        if (!removed) return;
        const nextQueue = queue.filter((_, i) => i !== index);
        const nextOriginal = originalQueue.filter((s) => s.id !== removed.id);
        if (!nextQueue.length) {
          audioEl?.pause();
          set({ queue: [], originalQueue: [], currentIndex: 0, isPlaying: false, nonce: nonce + 1 });
          return;
        }
        if (index === currentIndex) {
          set({ queue: nextQueue, originalQueue: nextOriginal, currentIndex: Math.min(index, nextQueue.length - 1), isPlaying: true, nonce: nonce + 1 });
        } else {
          set({ queue: nextQueue, originalQueue: nextOriginal, currentIndex: index < currentIndex ? currentIndex - 1 : currentIndex });
        }
      },
      moveQueueItem: (index, dir) => {
        const { queue, currentIndex } = get();
        const target = index + dir;
        if (index < 0 || target < 0 || index >= queue.length || target >= queue.length) return;
        const nextQueue = [...queue];
        [nextQueue[index], nextQueue[target]] = [nextQueue[target], nextQueue[index]];
        const currentId = queue[currentIndex]?.id;
        set({ queue: nextQueue, currentIndex: nextQueue.findIndex((s) => s.id === currentId) });
      },
      clearQueue: () => {
        audioEl?.pause();
        set({ queue: [], originalQueue: [], currentIndex: 0, isPlaying: false, nonce: get().nonce + 1 });
      },
      setQueueOpen: (open) => set({ queueOpen: open }),
      toggleQueueOpen: () => set({ queueOpen: !get().queueOpen }),
      setPlaying: (playing) => set({ isPlaying: playing }),
      setTime: (time) => set({ currentTime: time }),
      setDuration: (duration) => set({ duration: Number.isFinite(duration) && duration > 0 ? duration : 0 }),
      setError: (message) => set({ error: message }),
      handleEnded: () => get().next(true),
    }),
    { name: "music:player", skipHydration: false, partialize: (state) => ({ volume: state.volume, muted: state.muted, shuffle: state.shuffle, repeat: state.repeat }) }
  )
);
