"use client";

import { useEffect, useRef } from "react";
import PlayerBar from "@/components/player/PlayerBar";
import QueuePanel from "@/components/player/QueuePanel";
import Icon from "@/components/ui/Icon";
import { registerAudio, usePlayer } from "@/store/player";

/**
 * Owns the one audio element for the whole app.
 * Handles playing on request, media keys, and keyboard shortcuts.
 */
export default function PlayerRoot() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const nonce = usePlayer((s) => s.nonce);
  const volume = usePlayer((s) => s.volume);
  const muted = usePlayer((s) => s.muted);
  const currentSong = usePlayer((s) => s.queue[s.currentIndex] ?? null);
  const isPlaying = usePlayer((s) => s.isPlaying);
  const duration = usePlayer((s) => s.duration);
  const error = usePlayer((s) => s.error);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    registerAudio(audio);
    const state = usePlayer.getState();
    audio.volume = state.volume;
    audio.muted = state.muted;
    return () => registerAudio(null);
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = volume;
    audio.muted = muted;
  }, [volume, muted]);

  // Every explicit play request bumps "nonce". Load the current song and play it.
  useEffect(() => {
    if (nonce === 0) return;
    const audio = audioRef.current;
    if (!audio) return;
    const state = usePlayer.getState();
    const song = state.queue[state.currentIndex];
    if (!song) return;
    const absolute = new URL(song.audioUrl, window.location.href).href;
    if (audio.src !== absolute) {
      audio.src = partUrl(song.audioUrl);
      audio.load();
    } else if (audio.currentTime > 0) {
      audio.currentTime = 0;
      usePlayer.getState().setTime(0);
    }
    const started = audio.play();
    if (started) {
      started.catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (audioRef.current !== audio) return;
        if (audio.src !== absolute) return;
        usePlayer.getState().setPlaying(false);
        usePlayer.getState().setError("Could not play this song. Try again or pick another song.");
      });
    }
  }, [nonce]);

  // Keyboard shortcuts. Ignored while typing in a field.
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName ?? "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target?.isContentEditable) {
        if (e.key === "Enter" && tag !== "BUTTON") return;
        return;
      }
      const state = usePlayer.getState();
      if (e.key === "Escape" && state.queueOpen) {
        state.setQueueOpen(false);
        return;
      }
      if (!state.queue.length) return;

      switch (e.key) {
        case " ":
          if (tag === "BUTTON" || tag === "A" || target?.getAttribute("role") === "button") return;
          e.preventDefault();
          state.togglePlay();
          break;
        case "ArrowRight":
          if (e.shiftKey) { e.preventDefault(); state.next(); }
          else { e.preventDefault(); state.seek(state.currentTime + 5); }
          break;
        case "ArrowLeft":
          if (e.shiftKey) { e.preventDefault(); state.prev(); }
          else { e.preventDefault(); state.seek(state.currentTime - 5); }
          break;
        case "m":
        case "M":
          state.toggleMute();
          break;
        case "s":
        case "S":
          state.toggleShuffle();
          break;
        case "r":
        case "R":
          state.cycleRepeat();
          break;
        case "q":
        case "Q":
          state.toggleQueueOpen();
          break;
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Media keys (phones, keyboards, lock screens).
  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    const ms = navigator.mediaSession;
    const handlers: Array<[MediaSessionAction, MediaSessionActionHandler | null]> = [
      ["play", () => usePlayer.getState().togglePlay()],
      ["pause", () => usePlayer.getState().togglePlay()],
      ["nexttrack", () => usePlayer.getState().next()],
      ["previoustrack", () => usePlayer.getState().prev()],
      ["seekto", (details) => {
        if (typeof details.seekTime === "number") usePlayer.getState().seek(details.seekTime);
      }],
    ];
    for (const [action, handler] of handlers) {
      try {
        ms.setActionHandler(action, handler);
      } catch {
        // Action not supported by the browser. Skip it.
      }
    }
    return () => {
      for (const [action] of handlers) {
        try {
          ms.setActionHandler(action, null);
        } catch {
          // Ignore unsupported actions.
        }
      }
    };
  }, []);

  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator) || !currentSong) return;
    try {
      const artworkUrl = currentSong.coverUrl ? new URL(currentSong.coverUrl, window.location.href).href : "";
      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentSong.title,
        artist: currentSong.artistName,
        album: currentSong.albumTitle,
        artwork: artworkUrl ? [{ src: artworkUrl, sizes: "512x512" }] : [],
      });
    } catch {
      // Metadata is a nice-to-have. Ignore failures.
    }
  }, [currentSong]);

  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    try {
      navigator.mediaSession.playbackState = isPlaying ? "playing" : "paused";
      if (duration > 0 && currentSong) {
        const state = usePlayer.getState();
        navigator.mediaSession.setPositionState({
          duration,
          playbackRate: 1,
          position: Math.min(state.currentTime, duration),
        });
      }
    } catch {
      // Ignore position errors.
    }
  }, [isPlaying, duration, currentSong]);

  return (
    <>
      <audio
        ref={audioRef}
        preload="metadata"
        className="hidden"
        onTimeUpdate={(e) => usePlayer.getState().setTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => usePlayer.getState().setDuration(e.currentTarget.duration)}
        onDurationChange={(e) => usePlayer.getState().setDuration(e.currentTarget.duration)}
        onPlay={() => {
          usePlayer.getState().setPlaying(true);
          usePlayer.getState().setError(null);
        }}
        onPause={(e) => {
          if (!e.currentTarget.ended) usePlayer.getState().setPlaying(false);
        }}
        onEnded={() => usePlayer.getState().handleEnded()}
        onError={(e) => {
          const audio = e.currentTarget;
          if (!audio.src) return;
          usePlayer.getState().setPlaying(false);
          usePlayer.getState().setError("This song could not be loaded. Try another song.");
        }}
      />
      <QueuePanel />
      <PlayerBar />
      {error && (
        <div
          role="alert"
          className="fixed bottom-44 left-1/2 z-50 flex max-w-[92vw] -translate-x-1/2 items-center gap-2 rounded-full border border-rose-400/30 bg-zinc-900/95 px-4 py-2 text-sm text-rose-200 shadow-xl md:bottom-24"
        >
          <Icon name="info" className="h-4 w-4 shrink-0" />
          <span>{error}</span>
          <button
            type="button"
            aria-label="Dismiss message"
            onClick={() => usePlayer.getState().setError(null)}
            className="ml-1 flex h-6 w-6 items-center justify-center rounded-full text-rose-200/80 hover:bg-white/10 hover:text-white"
          >
            <Icon name="close" className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </>
  );
}

/** Keep relative URLs relative so the browser resolves them against the current origin. */
function partUrl(url: string) {
  return url;
}
