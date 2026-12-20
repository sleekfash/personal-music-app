"use client";

import { useRouter } from "next/navigation";
import { usePlaylists } from "@/store/playlists";
import { useCatalog } from "@/lib/useCatalog";
import Cover from "@/components/ui/Cover";
import Icon from "@/components/ui/Icon";
import SongList from "@/components/songs/SongList";
import type { Playlist } from "@/lib/types";
import { useState, useMemo } from "react";

export default function PlaylistDetail({ playlist }: { playlist: Playlist }) {
  const router = useRouter();
  const playlists = usePlaylists((s) => s.playlists);
  const hasHydrated = usePlaylists((s) => s.hasHydrated);
  const createPlaylist = usePlaylists((s) => s.createPlaylist);
  const addSongsToPlaylist = usePlaylists((s) => s.addSongsToPlaylist);
  const removeSongFromPlaylist = usePlaylists((s) => s.removeSongFromPlaylist);
  const deletePlaylist = usePlaylists((s) => s.deletePlaylist);
  const catalog = useCatalog();
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState(playlist.name);
  const [openAdd, setOpenAdd] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [addCandidates, setAddCandidates] = useState<Playlist["songIds"]>([]);
  const [removeOpen, setRemoveOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [removeId, setRemoveId] = useState<string | null>(null);

  const songs = catalog?.songs.filter((s) => playlist.songIds.includes(s.id)) ?? [];
  const totalDuration = useMemo(() => songs.reduce((sum, s) => sum + (Number.isFinite(s.durationSec) ? s.durationSec : 0), 0), [songs]);
  const totalText = formatDuration(totalDuration);

  function handleRename() {
    if (name.trim()) {
      usePlaylists.getState().renamePlaylist(playlist.id, name.trim());
    }
    setRenaming(false);
  }

  function handleAdd() {
    if (addCandidates.length > 0) {
      usePlaylists.getState().addSongsToPlaylist(playlist.id, addCandidates);
    }
    setOpenAdd(false);
    setSearchQuery("");
    setAddCandidates([]);
  }

  function handleRemove(id: string) {
    usePlaylists.getState().removeSongFromPlaylist(playlist.id, id);
    setRemoveOpen(false);
    setRemoveId(null);
  }

  function handleDelete() {
    usePlaylists.getState().deletePlaylist(playlist.id);
    setDeleteOpen(false);
    router.push("/library");
  }

  function handleExport(playlist: Playlist, format: "json" | "m3u") {
    const playlistSongs = (catalog?.songs ?? []).filter((s) => playlist.songIds.includes(s.id));
    const content = format === "json" ? buildPlaylistJson(playlist, playlistSongs) : buildM3U(playlist, playlistSongs, window.location.origin);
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
    <div>
      <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-white/10 bg-[#09090d]/90 backdrop-blur-md px-4 py-2">
        <a href="/" className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/5 hover:bg-white/10 transition">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 text-zinc-500"><path d="M19 14l-7 7-7-7" /></svg>
        </a>
        <a href="/library" className="text-sm text-zinc-400 hover:text-white">Library</a>
        <span className="ml-auto text-xs text-zinc-500">{playlist.songIds.length} songs</span>
      </header>

      <div className="mx-auto max-w-3xl px-4 py-6">
        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
          <div className="flex items-center gap-4">
            <button type="button" onClick={() => router.push("/library")} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/5 hover:bg-white/10 transition">
              <Icon name="music" className="h-5 w-5 text-zinc-400" />
            </button>
            <div className="min-w-0 flex-1">
              {renaming ? (
                <input
                  autoFocus
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") handleRename(); if (e.key === "Escape") setRenaming(false); }}
                  onBlur={handleRename}
                  placeholder="Playlist name"
                  maxLength={80}
                  className="w-full rounded-lg border border-white/10 bg-white/[0.05] px-3 py-2 text-sm font-semibold text-white placeholder:text-zinc-500 outline-none focus:border-violet-400/50"
                />
              ) : (
                <div className="group">
                  <h1 className="text-xl font-semibold text-white group-hover:text-violet-300">{playlist.name}</h1>
                  {playlist.description && <p className="mt-0.5 text-sm text-zinc-500">{playlist.description}</p>}
                </div>
              )}
            </div>
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => router.push("/library")} className="rounded-full h-8 w-8 flex items-center justify-center text-zinc-400 hover:bg-white/10 hover:text-white" aria-label="Back to library">
                <Icon name="music" className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={() => setOpenAdd(true)} className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-white/[0.10]">
              <Icon name="plus" className="h-4 w-4" />
              Add songs
            </button>
            <button type="button" onClick={() => setDeleteOpen(true)} className="inline-flex items-center gap-2 rounded-full border border-rose-400/20 bg-rose-950/20 px-3 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-950/40">
              <Icon name="trash" className="h-4 w-4" />
              Delete
            </button>
          </div>
        </div>

        {openAdd && (
          <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
            <div className="flex items-center gap-2">
              <input
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Escape") setOpenAdd(false); }}
                placeholder="Search songs, artists, albums"
                className="flex-1 rounded-lg border border-white/10 bg-white/[0.05] px-3 py-2 text-sm text-white placeholder:text-zinc-500 outline-none focus:border-violet-400/50"
              />
              <button type="button" onClick={() => setOpenAdd(false)} className="rounded-full px-3 py-2 text-xs font-medium text-zinc-400 hover:bg-white/10 disabled:opacity-30" disabled={!searchQuery.trim()}>
                Done
              </button>
            </div>
            {addCandidates.length > 0 && (
              <ul className="mt-3 flex flex-col gap-0.5 max-h-60 overflow-y-auto">
                {addCandidates.map((id) => {
                  const song = catalog.songs.find((s) => s.id === id);
                  if (!song) return null;
                  return (
                    <li key={song.id} className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-white/5 transition">
                      <Cover src={song.coverUrl} alt={song.title} sizes="32px" className="h-8 w-8 rounded-md" />
                      <span className="min-w-0 flex-1">
                        <span className="truncate text-sm text-white">{song.title}</span>
                        <span className="truncate text-xs text-zinc-400">{song.artistName}</span>
                      </span>
                      <button
                        type="button"
                        disabled={isAdded(song.id)}
                        onClick={() => addSongsToPlaylist(playlist.id, [song.id])}
                        className={`rounded-full h-7 w-7 flex items-center justify-center transition ${isAdded(song.id) ? "border border-white/10 bg-white/10 text-zinc-300" : "border border-white/10 bg-violet-500/20 text-violet-300 hover:bg-violet-500/40"}`}
                        aria-label={isAdded(song.id) ? "Already added" : "Add song"}
                      >
                        {isAdded(song.id) ? (
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4"><path d="M20 6 9 17l-5-5" /></svg>
                        ) : (
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4"><path d="M12 5v14m-7-7 7 7 7-7z" /></svg>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}

        {playlist.songIds.length > 0 && (
          <div className="mt-4 flex items-center justify-between border-t border-white/5 pt-3">
            <p className="text-xs text-zinc-500">{playlist.songIds.length} songs · {totalText}</p>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => handleExport(playlist, "json")} className="rounded-full border border-violet-400/25 bg-violet-500/10 px-3 py-1 text-xs font-medium text-violet-200 hover:bg-violet-500/20">Export JSON</button>
              <button type="button" onClick={() => handleExport(playlist, "m3u")} className="rounded-full border border-violet-400/25 bg-violet-500/10 px-3 py-1 text-xs font-medium text-violet-200 hover:bg-violet-500/20">Export M3U</button>
            </div>
          </div>
        )}

        <SongList songs={songs} showAlbum showIndex />
      </div>

      <AlertDialog open={removeOpen} title={playlist.name} onClose={() => setRemoveOpen(false)}>
        {removeId ? (
          <>Remove <span className="text-white">{(catalog?.songs ?? []).find((s) => s.id === removeId)?.title ?? "this song"}</span> from this playlist?</>
        ) : (
          "Choose a song to remove."
        )}
      </AlertDialog>

      <AlertDialog open={deleteOpen} title={playlist.name} onClose={() => setDeleteOpen(false)}>
        Delete this playlist? This cannot be undone.
      </AlertDialog>
    </div>
  );
}

function formatDuration(secs: number) {
  const mins = Math.floor(secs / 60);
  const seconds = secs % 60;
  return mins > 0 ? `${mins} min ${seconds}s` : `${Math.round(secs)}s`;
}

function AlertDialog({ open, title, onClose, children }: { open: boolean; title?: string; onClose: () => void; children?: React.ReactNode }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-sm rounded-2xl border border-white/10 bg-zinc-950/95 p-5 shadow-2xl shadow-black/60">
        <h3 className="text-base font-semibold text-white">{title}</h3>
        {children && <p className="mt-1.5 text-sm text-zinc-400">{children}</p>}
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-full px-3 py-1.5 text-xs font-medium text-zinc-400 hover:bg-white/10">Close</button>
          <button type="button" onClick={onClose} className="rounded-full bg-violet-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:brightness-110">Confirm</button>
        </div>
      </div>
    </div>
  );
}

function isAdded(id: string, songIds: string[] = []) {
  return songIds.includes(id);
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
