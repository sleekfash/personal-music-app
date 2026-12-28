import { promises as fs } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { SEED } from "@/data/seed";
import type { Catalog, RawCatalog, RawSong, Song } from "@/lib/types";

export const STORAGE_DIR = process.env.STORAGE_DIR?.trim() || path.join(process.cwd(), "storage");
const DB_PATH = path.join(STORAGE_DIR, "db.json");

type DbGlobal = {
  __musicDb?: RawCatalog;
  __musicDbLock?: Promise<unknown>;
};

const g = globalThis as unknown as DbGlobal;

const FALLBACK_COVER = "";

export function hydrate(raw: RawCatalog): Catalog {
  const artistById = new Map(raw.artists.map((a) => [a.id, a]));
  const albumById = new Map(raw.albums.map((a) => [a.id, a]));
  const albums = raw.albums.map((album) => ({
    ...album,
    artistName: artistById.get(album.artistId)?.name ?? "Unknown artist",
  }));
  const songs: Song[] = raw.songs.map((song) => {
    const artist = artistById.get(song.artistId);
    const album = albumById.get(song.albumId);
    return {
      ...song,
      artistName: artist?.name ?? "Unknown artist",
      albumTitle: album?.title ?? "Unknown album",
      coverUrl: album?.coverUrl || FALLBACK_COVER,
    };
  });
  songs.sort((a, b) => {
    const album = a.albumTitle.localeCompare(b.albumTitle);
    return album !== 0 ? album : a.trackNo - b.trackNo;
  });
  return {
    artists: [...raw.artists].sort((a, b) => a.name.localeCompare(b.name)),
    albums: albums.sort((a, b) => a.title.localeCompare(b.title)),
    songs,
  };
}

async function persist(raw: RawCatalog) {
  await fs.mkdir(STORAGE_DIR, { recursive: true });
  const tmp = `${DB_PATH}.${process.pid}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(raw, null, 2), "utf8");
  await fs.rename(tmp, DB_PATH);
}

async function loadRaw(): Promise<RawCatalog> {
  if (g.__musicDb) return g.__musicDb;
  try {
    const text = await fs.readFile(DB_PATH, "utf8");
    g.__musicDb = JSON.parse(text) as RawCatalog;
  } catch {
    g.__musicDb = structuredClone(SEED);
    await persist(g.__musicDb);
  }
  return g.__musicDb;
}

function withLock<T>(task: () => Promise<T>): Promise<T> {
  const prev = g.__musicDbLock ?? Promise.resolve();
  const next = prev.catch(() => undefined).then(task);
  g.__musicDbLock = next.catch(() => undefined);
  return next;
}

export async function getCatalog(): Promise<Catalog> {
  return hydrate(await loadRaw());
}

export type NewSongInput = {
  title: string;
  artistName: string;
  albumTitle: string;
  genre: string;
  audioUrl: string;
  coverUrl: string;
  durationSec: number;
};

function slug(text: string) {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "item"
  );
}

export async function addSong(input: NewSongInput): Promise<Song> {
  return withLock(async () => {
    const raw = await loadRaw();
    const now = new Date().toISOString();

    const artistName = input.artistName.trim();
    let artist = raw.artists.find((a) => a.name.toLowerCase() === artistName.toLowerCase());
    if (!artist) {
      artist = {
        id: `ar-${slug(artistName)}-${randomUUID().slice(0, 6)}`,
        name: artistName,
        bio: "",
      };
      raw.artists.push(artist);
    }

    const albumTitle = input.albumTitle.trim();
    let album = raw.albums.find(
      (a) => a.artistId === artist.id && a.title.toLowerCase() === albumTitle.toLowerCase()
    );
    if (!album) {
      album = {
        id: `al-${slug(albumTitle)}-${randomUUID().slice(0, 6)}`,
        title: albumTitle,
        artistId: artist.id,
        coverUrl: input.coverUrl || "",
        year: new Date().getFullYear(),
        genre: input.genre,
      };
      raw.albums.push(album);
    } else if (!album.coverUrl && input.coverUrl) {
      album.coverUrl = input.coverUrl;
    }

    const trackNo =
      raw.songs.filter((s) => s.albumId === album.id).reduce((max, s) => Math.max(max, s.trackNo), 0) + 1;

    const rawSong: RawSong = {
      id: `sg-${slug(input.title)}-${randomUUID().slice(0, 6)}`,
      title: input.title.trim(),
      artistId: artist.id,
      albumId: album.id,
      audioUrl: input.audioUrl,
      genre: input.genre || album.genre || "Other",
      durationSec: Math.max(0, Math.round(input.durationSec || 0)),
      trackNo,
      createdAt: now,
    };
    raw.songs.push(rawSong);
    await persist(raw);

    const catalog = hydrate(raw);
    const song = catalog.songs.find((s) => s.id === rawSong.id);
    if (!song) throw new Error("Song was saved but could not be read back.");
    return song;
  });
}
