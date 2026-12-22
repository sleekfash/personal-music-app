import type { DBSchema, IDBPDatabase, IDBPTransaction, StoreNames } from "idb";

export const DATABASE_NAME = "personal-music-app";
export const SCHEMA_VERSION = 1;

export type RecordSource = "seed" | "imported";
export type BlobKind = "audio" | "cover";

export type TrackRecord = {
  id: string;
  title: string;
  artistId: string;
  albumId: string;
  artistName: string;
  albumTitle: string;
  genre: string;
  durationSec: number;
  trackNo: number;
  createdAt: string;
  source: RecordSource;
  blobId?: string;
  mimeType?: string;
  fileName?: string;
  sizeBytes?: number;
  coverBlobId?: string;
  staticCoverUrl?: string;
  staticAudioUrl?: string;
  updatedAt: string;
};

export type BlobRecord = {
  id: string;
  kind: BlobKind;
  trackId?: string;
  mimeType: string;
  size: number;
  data: Blob;
  createdAt: string;
};

export type ArtistRecord = {
  id: string;
  name: string;
  bio: string;
  createdAt: string;
  source: RecordSource;
  nameLower: string;
};

export type AlbumRecord = {
  id: string;
  title: string;
  artistId: string;
  artistName: string;
  year: number;
  genre: string;
  coverBlobId?: string;
  staticCoverUrl?: string;
  source: RecordSource;
  createdAt: string;
  titleLower: string;
};

export type PlaylistRecord = {
  id: string;
  name: string;
  description: string;
  trackIds: string[];
  createdAt: string;
  updatedAt: string;
};

export type FavoriteRecord = {
  trackId: string;
  addedAt: string;
};

export type HistoryRecord = {
  id?: number;
  trackId: string;
  playedAt: string;
  titleSnapshot: string;
  artistSnapshot: string;
};

export type SettingsRecord = {
  key: string;
  value: unknown;
};

export interface MusicDatabaseSchema extends DBSchema {
  tracks: {
    key: string;
    value: TrackRecord;
    indexes: {
      artistId: string;
      albumId: string;
      createdAt: string;
      source: RecordSource;
    };
  };
  blobs: {
    key: string;
    value: BlobRecord;
    indexes: {
      trackId: string;
      kind: BlobKind;
    };
  };
  artists: {
    key: string;
    value: ArtistRecord;
    indexes: {
      nameLower: string;
    };
  };
  albums: {
    key: string;
    value: AlbumRecord;
    indexes: {
      artistId: string;
      titleLower: string;
    };
  };
  playlists: {
    key: string;
    value: PlaylistRecord;
    indexes: {
      updatedAt: string;
    };
  };
  favorites: {
    key: string;
    value: FavoriteRecord;
    indexes: {
      addedAt: string;
    };
  };
  history: {
    key: number;
    value: HistoryRecord;
    indexes: {
      playedAt: string;
      trackId: string;
    };
  };
  settings: {
    key: string;
    value: SettingsRecord;
  };
}

export type MusicStoreName = StoreNames<MusicDatabaseSchema>;

export function upgradeMusicDatabase(
  database: IDBPDatabase<MusicDatabaseSchema>,
  oldVersion: number,
  _newVersion: number | null,
  transaction: IDBPTransaction<MusicDatabaseSchema, MusicStoreName[], "versionchange">,
): void {
  if (oldVersion < 1) {
    const tracks = database.createObjectStore("tracks", { keyPath: "id" });
    tracks.createIndex("artistId", "artistId");
    tracks.createIndex("albumId", "albumId");
    tracks.createIndex("createdAt", "createdAt");
    tracks.createIndex("source", "source");

    const blobs = database.createObjectStore("blobs", { keyPath: "id" });
    blobs.createIndex("trackId", "trackId");
    blobs.createIndex("kind", "kind");

    const artists = database.createObjectStore("artists", { keyPath: "id" });
    artists.createIndex("nameLower", "nameLower");

    const albums = database.createObjectStore("albums", { keyPath: "id" });
    albums.createIndex("artistId", "artistId");
    albums.createIndex("titleLower", "titleLower");

    const playlists = database.createObjectStore("playlists", { keyPath: "id" });
    playlists.createIndex("updatedAt", "updatedAt");

    const favorites = database.createObjectStore("favorites", { keyPath: "trackId" });
    favorites.createIndex("addedAt", "addedAt");

    const history = database.createObjectStore("history", { keyPath: "id", autoIncrement: true });
    history.createIndex("playedAt", "playedAt");
    history.createIndex("trackId", "trackId");

    database.createObjectStore("settings", { keyPath: "key" });

    transaction.objectStore("settings").put({ key: "schemaVersion", value: 1 });
  }
}
