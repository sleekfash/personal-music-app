import type { Playlist, Song } from "@/lib/types";
import { formatTime } from "@/lib/player";

export type ImportedEntry = {
  title: string;
  artist?: string;
  durationSec?: number;
  url?: string;
};

export type ImportResult = {
  name: string;
  description: string;
  songIds: string[];
  unmatched: ImportedEntry[];
};

export function newPlaylistId() {
  return `pl-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function getPlaylist(id: string): Playlist | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    const raw = localStorage.getItem("music:playlists");
    if (!raw) return undefined;
    const data = JSON.parse(raw) as { playlists?: Playlist[] };
    return data.playlists?.find((p) => p.id === id);
  } catch {
    return undefined;
  }
}

/** Build an extended M3U playlist file. */
export function buildM3U(playlist: Pick<Playlist, "name">, songs: Song[], origin: string): string {
  const lines = ["#EXTM3U", `#PLAYLIST:${playlist.name}`];
  for (const song of songs) {
    lines.push(`#EXTINF:${Math.round(song.durationSec)},${song.artistName} - ${song.title}`);
    lines.push(song.audioUrl.startsWith("http") ? song.audioUrl : `${origin}${song.audioUrl}`);
  }
  return lines.join("\n") + "\n";
}

/** Parse an M3U or M3U8 playlist into entries. */
export function parseM3U(text: string): { name: string; entries: ImportedEntry[] } {
  const lines = text.split(/\r?\n/);
  const entries: ImportedEntry[] = [];
  let name = "";
  let pending: ImportedEntry | null = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    if (line.startsWith("#EXTM3U")) continue;
    if (line.toUpperCase().startsWith("#PLAYLIST:")) {
      name = line.slice("#PLAYLIST:".length).trim();
      continue;
    }
    if (line.toUpperCase().startsWith("#EXTINF:")) {
      const body = line.slice("#EXTINF:".length);
      const comma = body.indexOf(",");
      const durText = comma >= 0 ? body.slice(0, comma) : body;
      const label = comma >= 0 ? body.slice(comma + 1).trim() : "";
      const duration = Number.parseFloat(durText);
      const parts = label.split(" - ");
      const artist = parts.length > 1 ? parts[0].trim() : undefined;
      const title = parts.length > 1 ? parts.slice(1).join(" - ").trim() : label;
      pending = {
        title,
        artist,
        durationSec: Number.isFinite(duration) && duration > 0 ? duration : undefined,
      };
      continue;
    }
    if (line.startsWith("#")) continue;
    const entry: ImportedEntry = pending ?? { title: decodeURIComponent(line.split("/").pop() || "Untitled") };
    entry.url = line;
    entries.push(entry);
    pending = null;
  }
  return { name, entries };
}

function matchEntry(entry: ImportedEntry, songs: Song[]): Song | undefined {
  const norm = (v: string) => v.toLowerCase().trim();
  if (entry.url) {
    const urlPath = entry.url.split("?")[0];
    const byUrl = songs.find((s) => urlPath.endsWith(s.audioUrl) || s.audioUrl.endsWith(urlPath.split("/").pop() || "__none__"));
    if (byUrl) return byUrl;
  }
  const title = norm(entry.title || "");
  if (!title) return undefined;
  const artist = entry.artist ? norm(entry.artist) : "";
  if (artist) {
    const exact = songs.find((s) => norm(s.title) === title && norm(s.artistName) === artist);
    if (exact) return exact;
  }
  return songs.find((s) => norm(s.title) === title);
}

/** Import either an M3U playlist or our JSON playlist format. */
export function importPlaylistFile(text: string, fileName: string, songs: Song[]): ImportResult {
  const fallbackName = fileName.replace(/\.[^.]+$/, "") || "Imported playlist";
  let entries: ImportedEntry[] = [];
  let name = fallbackName;
  let description = "";

  const trimmed = text.trim();
  const looksJson = trimmed.startsWith("{") || trimmed.startsWith("[");
  if (looksJson) {
    const data = JSON.parse(trimmed) as {
      name?: string;
      description?: string;
      songs?: Array<string | { id?: string; title?: string; artist?: string }>;
    };
    if (data.name) name = data.name;
    if (data.description) description = data.description;
    for (const item of data.songs ?? []) {
      if (typeof item === "string") entries.push({ title: item });
      else entries.push({ title: item.title ?? "", artist: item.artist, url: undefined, durationSec: undefined });
    }
  } else {
    const parsed = parseM3U(text);
    if (parsed.name) name = parsed.name;
    entries = parsed.entries;
  }

  const songIds: string[] = [];
  const unmatched: ImportedEntry[] = [];
  for (const entry of entries) {
    const match = matchEntry(entry, songs);
    if (match) {
      if (!songIds.includes(match.id)) songIds.push(match.id);
    } else {
      unmatched.push(entry);
    }
  }
  return { name, description, songIds, unmatched };
}

export function buildPlaylistJson(playlist: Playlist, songs: Song[]): string {
  return JSON.stringify(
    {
      format: "mymusic-playlist",
      version: 1,
      name: playlist.name,
      description: playlist.description,
      exportedAt: new Date().toISOString(),
      songs: songs.map((song) => ({
        id: song.id,
        title: song.title,
        artist: song.artistName,
        album: song.albumTitle,
        audioUrl: song.audioUrl,
      })),
    },
    null,
    2
  );
}

export function playlistDuration(songs: Song[]): string {
  const total = songs.reduce((sum, song) => sum + song.durationSec, 0);
  if (total < 60) return `${Math.round(total)} sec`;
  return `${Math.floor(total / 60)} min`;
}

export { formatTime };
