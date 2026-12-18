"use client";

import { useEffect, useRef, useState } from "react";
import { songs, type Song } from "@/data/songs";
import PlayerBar from "@/components/PlayerBar";

export default function Home() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [currentSong, setCurrentSong] = useState<Song | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentSong) return;
    audio.src = currentSong.src;
    audio.load();
    audio.play().catch(() => setIsPlaying(false));
  }, [currentSong]);

  function playSong(song: Song) {
    setCurrentTime(0);
    setDuration(0);
    setCurrentSong(song);
  }

  function handleSelect(song: Song) {
    if (currentSong?.id === song.id) {
      handleTogglePlay();
      return;
    }
    playSong(song);
  }

  function handleTogglePlay() {
    const audio = audioRef.current;
    if (!audio || !currentSong) return;
    if (audio.paused) {
      audio.play().catch(() => setIsPlaying(false));
    } else {
      audio.pause();
    }
  }

  function handleSeek(time: number) {
    const audio = audioRef.current;
    if (!audio || !currentSong) return;
    audio.currentTime = time;
    setCurrentTime(time);
  }

  function step(offset: number) {
    if (!currentSong) return;
    const index = songs.findIndex((s) => s.id === currentSong.id);
    const next = songs[(index + offset + songs.length) % songs.length];
    playSong(next);
  }

  const normalizedQuery = query.trim().toLowerCase();
  const filteredSongs = normalizedQuery
    ? songs.filter((song) =>
        [song.title, song.artist, song.album].some((field) =>
          field.toLowerCase().includes(normalizedQuery)
        )
      )
    : songs;

  return (
    <div className="min-h-screen">
      <main className="mx-auto max-w-2xl px-5 pb-40 pt-12">
        <header className="mb-8">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-violet-400">
            Your library
          </p>
          <h1 className="bg-gradient-to-r from-white to-zinc-400 bg-clip-text text-4xl font-bold tracking-tight text-transparent">
            My Music
          </h1>
          <p className="mt-2 text-sm text-zinc-400">
            Placeholder songs for the first version.
          </p>
        </header>

        <div className="relative mb-5">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search songs, artists, albums"
            aria-label="Search songs"
            className="w-full rounded-2xl border border-white/10 bg-white/[0.04] py-3 pl-11 pr-4 text-sm text-white placeholder:text-zinc-500 outline-none transition focus:border-violet-400/50 focus:bg-white/[0.07] focus:ring-2 focus:ring-violet-500/20"
          />
        </div>

        {filteredSongs.length === 0 ? (
          <p className="rounded-2xl border border-white/5 bg-white/[0.03] p-6 text-center text-sm text-zinc-400">
            No songs match &ldquo;{query.trim()}&rdquo;.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {filteredSongs.map((song) => {
              const active = currentSong?.id === song.id;
              const playing = active && isPlaying;
              return (
                <li key={song.id}>
                  <button
                    type="button"
                    onClick={() => handleSelect(song)}
                    className={`group flex w-full items-center gap-4 rounded-2xl p-3 text-left ring-1 transition ${
                      active
                        ? "bg-violet-500/15 ring-violet-400/40"
                        : "bg-white/[0.04] ring-white/5 hover:bg-white/[0.08] hover:ring-white/10"
                    }`}
                  >
                    <span
                      className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl shadow-lg"
                      style={{ backgroundColor: song.color }}
                    >
                      {playing && (
                        <span className="equalizer flex h-4 items-end gap-[3px]">
                          <span />
                          <span />
                          <span />
                        </span>
                      )}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-sm font-semibold text-white">
                        {song.title}
                      </span>
                      <span className="truncate text-xs text-zinc-400">
                        {song.artist}
                      </span>
                    </span>
                    <span className="text-xs tabular-nums text-zinc-500">
                      {song.duration}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </main>

      <PlayerBar
        song={currentSong}
        isPlaying={isPlaying}
        currentTime={currentTime}
        duration={duration}
        onTogglePlay={handleTogglePlay}
        onSeek={handleSeek}
        onPrev={() => step(-1)}
        onNext={() => step(1)}
      />
      <audio
        ref={audioRef}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          setDuration(Number.isFinite(d) ? d : 0);
        }}
        onEnded={(e) => {
          e.currentTarget.currentTime = 0;
          step(1);
        }}
        onPause={() => setIsPlaying(false)}
        onPlay={() => setIsPlaying(true)}
      />
    </div>
  );
}
