import { SEED } from "@/data/seed";
import { openMusicDatabase } from "./database";
import { runStorageOperation } from "./errors";
import type { AlbumRecord, ArtistRecord, SettingsRecord, TrackRecord } from "./schema";

export const SEED_CATALOG_VERSION = 1;
export const SEED_MARKER_KEY = "seedCatalog";

const SEED_CREATED_AT = "2026-01-01T00:00:00.000Z";

export type SeedBootstrapResult = {
  status: "seeded" | "already-seeded";
  counts: {
    artists: number;
    albums: number;
    tracks: number;
  };
};

const SEED_COUNTS: SeedBootstrapResult["counts"] = {
  artists: SEED.artists.length,
  albums: SEED.albums.length,
  tracks: SEED.songs.length,
};

function requireSeedValue<T>(
  values: ReadonlyMap<string, T>,
  id: string,
  label: string,
): T {
  const value = values.get(id);
  if (value === undefined) {
    throw new Error(`Seed data is missing ${label}: ${id}`);
  }
  return value;
}

function buildSeedRecords(): {
  artists: ArtistRecord[];
  albums: AlbumRecord[];
  tracks: TrackRecord[];
} {
  const artistsById = new Map(
    SEED.artists.map((artist) => [
      artist.id,
      { id: artist.id, name: artist.name } as const,
    ]),
  );
  const albumsById = new Map(SEED.albums.map((album) => [album.id, album]));

  const artists: ArtistRecord[] = SEED.artists.map((artist) => ({
    id: artist.id,
    name: artist.name,
    bio: artist.bio,
    createdAt: SEED_CREATED_AT,
    source: "seed",
    nameLower: artist.name.toLowerCase(),
  }));

  const albums: AlbumRecord[] = SEED.albums.map((album) => {
    const artist = requireSeedValue(artistsById, album.artistId, "artist");
    return {
      id: album.id,
      title: album.title,
      artistId: album.artistId,
      artistName: artist.name,
      year: album.year,
      genre: album.genre,
      staticCoverUrl: album.coverUrl,
      source: "seed",
      createdAt: SEED_CREATED_AT,
      titleLower: album.title.toLowerCase(),
    };
  });

  const tracks: TrackRecord[] = SEED.songs.map((song) => {
    const artist = requireSeedValue(artistsById, song.artistId, "artist");
    const album = requireSeedValue(albumsById, song.albumId, "album");
    return {
      id: song.id,
      title: song.title,
      artistId: song.artistId,
      albumId: song.albumId,
      artistName: artist.name,
      albumTitle: album.title,
      genre: song.genre,
      durationSec: song.durationSec,
      trackNo: song.trackNo,
      createdAt: song.createdAt,
      updatedAt: song.createdAt,
      source: "seed",
      staticAudioUrl: song.audioUrl,
      staticCoverUrl: album.coverUrl,
    };
  });

  return { artists, albums, tracks };
}

function isCurrentSeedMarker(record: SettingsRecord | undefined): boolean {
  if (!record || typeof record.value !== "object" || record.value === null) {
    return false;
  }
  return (record.value as { version?: unknown }).version === SEED_CATALOG_VERSION;
}

function seedResult(status: SeedBootstrapResult["status"]): SeedBootstrapResult {
  return { status, counts: { ...SEED_COUNTS } };
}

async function writeSeedCatalog(seededAt: string): Promise<SeedBootstrapResult> {
  const database = await openMusicDatabase();
  const records = buildSeedRecords();
  const transaction = database.transaction(
    ["artists", "albums", "tracks", "settings"],
    "readwrite",
  );
  const settings = transaction.objectStore("settings");
  const marker = await settings.get(SEED_MARKER_KEY);

  if (isCurrentSeedMarker(marker)) {
    await transaction.done;
    return seedResult("already-seeded");
  }

  const artistStore = transaction.objectStore("artists");
  for (const artist of records.artists) {
    if ((await artistStore.get(artist.id)) === undefined) {
      await artistStore.add(artist);
    }
  }

  const albumStore = transaction.objectStore("albums");
  for (const album of records.albums) {
    if ((await albumStore.get(album.id)) === undefined) {
      await albumStore.add(album);
    }
  }

  const trackStore = transaction.objectStore("tracks");
  for (const track of records.tracks) {
    if ((await trackStore.get(track.id)) === undefined) {
      await trackStore.add(track);
    }
  }

  await settings.put({
    key: SEED_MARKER_KEY,
    value: { version: SEED_CATALOG_VERSION, seededAt },
  });
  await transaction.done;
  return seedResult("seeded");
}

export async function bootstrapSeedCatalog(
  seededAt: string | Date = new Date(),
): Promise<SeedBootstrapResult> {
  return runStorageOperation("bootstrapSeedCatalog", () => {
    const timestamp = typeof seededAt === "string" ? seededAt : seededAt.toISOString();
    return writeSeedCatalog(timestamp);
  });
}
