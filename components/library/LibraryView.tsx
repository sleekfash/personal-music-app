"use client";

import { useRouter } from "next/navigation";
import { usePlaylists } from "@/store/playlists";
import { useCatalog } from "@/lib/useCatalog";
import Cover from "@/components/ui/Cover";
import Icon from "@/components/ui/Icon";
import type { Playlist } from "@/lib/types";
import { useState } from "react";

export default function LibraryView() {
  const router = useRouter();
  const playlists = usePlaylists((s) => s.playlists);
  const hasHydrated = usePlaylists((s) => s.hasHydrated);
  const createPlaylist = usePlaylists((s) => s.createPlaylist);
  const addSongsToPlaylist = usePlaylists((s) => s.addSongsToPlaylist);
  const removeSongFromPlaylist = usePlaylists((s) => s.removeSongFromPlaylist);
  const deletePlaylist = usePlaylists((s) => s.deletePlaylist);
  const catalog = useCatalog();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");

  function handleCreate() {
    const id = createPlaylist(name || "New playlist");
    setName("");
    setCreating(false);
    router.push(`/playlists/${id}`);
  }

  function handleImport(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = reader.result as string;
        const { name, description, songIds } = parsePlaylistFile(text, catalog?.songs ?? []);
        const id = createPlaylist(name || "Imported playlist", songIds, description);
        router.push(`/playlists/${id}`);
      } catch {
        window.alert("Could not import that file.");
      }
    };
    reader.readAsText(file);
  }

  function handleExport(playlist: Playlist, format: "json" | "m3u") {
    const songs = (catalog?.songs ?? []).filter((s) => playlist.songIds.includes(s.id));
    const content = format === "json" ? buildPlaylistJson(playlist, songs) : buildM3U(playlist, songs, window.location.origin);
    const blob = new Blob([content], { type: format === "json" ? "application/json" : "audio/x-mpegurl;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = playlist.name.replace(/[^a-z0-9]/gi, "_").slice(0, 80) + (format === "json" ? ".json" : ".m3u");
    a.click();
    URL.revokeObjectURL(url);
  }

  if (!catalog || !hasHydrated) {
    return <div className="flex h-32 w-full items-center justify-center text-sm text-zinc-400">Loading…</div>;
  }

  return (
    <div className="fade-up">
      <header className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-white">Library</h1>
        <p className="mt-2 text-sm text-zinc-400">Your playlists and saved music. Playlists are saved for this browser.</p>
      </header>

      <div className="flex flex-wrap gap-3 mb-5">
        <button type="button" onClick={handleCreate} className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-3 py-2 text-xs font-medium text-zinc-400 hover:bg-white/[0.10]">
          <Icon name="plus" className="h-4 w-4" />
          <span className="hidden sm:inline">New playlist</span>
        </button>
        <input type="file" accept=".m3u,.m3u8,.json" onChange={(e) => { const file = e.target.files?.[0]; if (file) handleImport(file); e.target.value = ""; }} className="hidden" id="import-file" />
        <button type="button" onClick={() => document.getElementById("import-file")?.click()} className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-white/[0.10]">
          <Icon name="upload" className="h-4 w-4" />
          <span className="hidden sm:inline">Import</span>
        </button>
      </div>

      {creating && (
        <div className="mb-5 rounded-2xl border border-white/10 bg-white/[0.05] p-4">
          <p className="text-sm font-semibold text-white">New playlist</p>
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") handleCreate(); if (e.key === "Escape") { setCreating(false); setName(""); } }}
            placeholder="Playlist name"
            maxLength={80}
            className="mt-2 w-full rounded-lg border border-white/10 bg-white/[0.05] px-3 py-2 text-sm text-white placeholder:text-zinc-500 outline-none focus:border-violet-400/50"
          />
          <div className="mt-3 flex items-center justify-end gap-2">
            <button type="button" onClick={() => { setCreating(false); setName(""); }} className="rounded-full px-3 py-1.5 text-xs font-medium text-zinc-400 hover:bg-white/10">Cancel</button>
            <button type="button" onClick={handleCreate} className="rounded-full bg-[var(--accent,#8b5cf6)] px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:brightness-110">Create</button>
          </div>
        </div>
      )}

      {playlists.length === 0 ? (
        <div className="flex h-40 flex-col items-center justify-center rounded-2xl border border-white/5 bg-white/[0.03] text-center">
          <Icon name="music" className="h-10 w-10 text-zinc-600" />
          <p className="mt-3 text-sm text-zinc-400">No playlists yet.</p>
          <p className="text-xs text-zinc-500">Use the + button to make your first playlist.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {playlists.map((playlist) => {
            const songs = (catalog?.songs ?? []).filter((s) => playlist.songIds.includes(s.id));
            const totalDuration = songs.reduce((sum, s) => sum + (Number.isFinite(s.durationSec) ? s.durationSec : 0), 0);
            const totalText = formatDuration(totalDuration);

            return (
              <div key={playlist.id} className="group rounded-xl border border-white/5 bg-white/[0.04] px-3 py-3 transition hover:border-white/10">
                <div className="flex items-center gap-3">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] overflow-hidden">
                      {songs[0] && <Cover src={songs[0].coverUrl} alt={playlist.name} sizes="40px" className="h-10 w-10 rounded-lg" />}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-white group-hover:text-violet-300">{playlist.name}</p>
                      <p className="text-xs text-zinc-500">{songs.length} song{songs.length === 1 ? "" : "s"} · {totalText}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => router.push(`/playlists/${playlist.id}`)} className="rounded-full h-8 w-8 flex items-center justify-center text-zinc-400 hover:bg-white/10 hover:text-white" aria-label={`Open ${playlist.name}`}>
                      <Icon name="music" className="h-4 w-4" />
                    </button>
                    <button type="button" onClick={() => deletePlaylist(playlist.id)} className="rounded-full h-8 w-8 flex items-center justify-center text-zinc-500 hover:bg-white/10 hover:text-rose-300" aria-label={`Delete ${playlist.name}`}>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4"><path d="M3 6h18" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" /></svg>
                    </button>
                  </div>
                </div>
                <div className="mt-1 border-t border-white/5">
                  <div className="flex flex-wrap gap-1.5 pt-2">
                    {songs.length > 0 && (
                      <button type="button" onClick={() => { for (const song of songs) addSongsToPlaylist(playlist.id, [song.id]); }} className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] text-zinc-400 hover:bg-white/[0.10] hover:text-white transition uppercase tracking-wider font-medium">
                        {formatDuration(totalDuration)} · <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-[10px]">{songs.length} songs</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function formatDuration(secs: number) {
  const mins = Math.floor(secs / 60);
  const seconds = secs % 60;
  return mins > 0 ? `${mins} min ${seconds}s` : `${Math.round(secs)}s`;
}

function buildM3U(playlist: { name: string; songIds: string[] }, songs: { id: string; title: string; artistName: string; albumTitle: string; audioUrl: string; durationSec: number }[], origin: string) {
  const lines = ["#EXTM3U", `#PLAYLIST:${playlist.name}`];
  for (const song of songs) {
    lines.push(`#EXTINF:${Math.round(song.durationSec)},${song.artistName} - ${song.title}`);
    lines.push(song.audioUrl.startsWith("http") ? song.audioUrl : `${origin}${song.audioUrl}`);
  }
  return lines.join("\n") + "\n";
}

function buildPlaylistJson(playlist: { name: string; description: string; songIds: string[] }, songs: { id: string; title: string; artistName: string; albumTitle: string; audioUrl: string }[]) {
  return JSON.stringify({ format: "mymusic-playlist", version: 1, name: playlist.name, description: playlist.description, exportedAt: new Date().toISOString(), songs: songs.map((s) => ({ id: s.id, title: s.title, artist: s.artistName, album: s.albumTitle, audioUrl: s.audioUrl })) }, null, 2);
}

function parseM3U(text: string) {
  const lines = text.split(/\r?\n/);
  const entries: { title: string; artist?: string; durationSec?: number; url?: string }[] = [];
  let name = "";
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith("#EXTM3U")) continue;
    if (line.startsWith("#PLAYLIST:")) { name = line.slice("#PLAYLIST:".length).trim(); continue; }
    if (line.startsWith("#EXTINF:")) {
      const body = line.slice("#EXTINF:".length);
      const comma = body.indexOf(",");
      const dur = comma >= 0 ? body.slice(0, comma) : body;
      const label = comma >= 0 ? body.slice(comma + 1).trim() : "";
      const duration = Number.parseFloat(dur);
      const parts = label.split(" - ");
      entries.push({ title: parts.slice(1).join(" - ").trim() || label, artist: parts[0]?.trim(), durationSec: Number.isFinite(duration) && duration > 0 ? duration : undefined });
      continue;
    }
    if (line.startsWith("#")) continue;
    if (entries[entries.length - 1]) entries[entries.length - 1].url = line;
  }
  return { name, entries };
}

function parsePlaylistFile(text: string, songs: any[]) {
  const trimmed = text.trim();
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    const data = JSON.parse(trimmed) as { name?: string; description?: string; songs?: Array<string | { title?: string }> };
    const songIds: string[] = [];
    for (const item of data.songs ?? []) {
      if (typeof item === "string") {
        const match = songs.find((s: any) => s.id === item);
        if (match) songIds.push(match.id);
      } else if (item && typeof item === "object") {
        const byTitle = songs.find((s: any) => s.title === (item as any).title);
        if (byTitle) songIds.push(byTitle.id);
      }
    }
    return { name: data.name ?? "Imported", description: data.description ?? "", songIds };
  }
  const parsed = parseM3U(text);
  const songIds: string[] = [];
  for (const entry of parsed.entries) {
    const byTitle = songs.find((s: any) => s.title.toLowerCase() === entry.title.toLowerCase());
    if (byTitle) songIds.push(byTitle.id);
  }
  return { name: parsed.name || "Imported", description: "", songIds };
}
