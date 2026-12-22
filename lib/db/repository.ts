import { openMusicDatabase } from "./database";
import { RecordNotFoundError, runStorageOperation } from "./errors";
import type { BlobKind, BlobRecord, TrackRecord } from "./schema";

export async function createTrackRecord(track: TrackRecord): Promise<TrackRecord> {
  return runStorageOperation("createTrackRecord", async () => {
    const database = await openMusicDatabase();
    await database.add("tracks", track);
    return track;
  });
}

export async function getTrackRecord(id: string): Promise<TrackRecord | undefined> {
  return runStorageOperation("getTrackRecord", async () => {
    const database = await openMusicDatabase();
    return database.get("tracks", id);
  });
}

export async function updateTrackRecord(
  id: string,
  changes: Partial<Omit<TrackRecord, "id">>,
): Promise<TrackRecord> {
  return runStorageOperation("updateTrackRecord", async () => {
    const database = await openMusicDatabase();
    const transaction = database.transaction("tracks", "readwrite");
    const stored = await transaction.store.get(id);

    if (!stored) {
      transaction.abort();
      await transaction.done.catch(() => undefined);
      throw new RecordNotFoundError("updateTrackRecord", `Track not found: ${id}`);
    }

    const updated: TrackRecord = { ...stored, ...changes, id };
    await transaction.store.put(updated);
    await transaction.done;
    return updated;
  });
}

export async function deleteTrackRecord(id: string): Promise<boolean> {
  return runStorageOperation("deleteTrackRecord", async () => {
    const database = await openMusicDatabase();
    const transaction = database.transaction("tracks", "readwrite");
    const stored = await transaction.store.get(id);

    if (!stored) {
      await transaction.done;
      return false;
    }

    await transaction.store.delete(id);
    await transaction.done;
    return true;
  });
}

export async function getTracksByArtist(artistId: string): Promise<TrackRecord[]> {
  return runStorageOperation("getTracksByArtist", async () => {
    const database = await openMusicDatabase();
    return database.getAllFromIndex("tracks", "artistId", artistId);
  });
}

export async function getTracksByAlbum(albumId: string): Promise<TrackRecord[]> {
  return runStorageOperation("getTracksByAlbum", async () => {
    const database = await openMusicDatabase();
    return database.getAllFromIndex("tracks", "albumId", albumId);
  });
}

export async function createBlobRecord(record: BlobRecord): Promise<BlobRecord> {
  return runStorageOperation("createBlobRecord", async () => {
    const database = await openMusicDatabase();
    await database.add("blobs", record);
    return record;
  });
}

export async function getBlobRecord(id: string): Promise<BlobRecord | undefined> {
  return runStorageOperation("getBlobRecord", async () => {
    const database = await openMusicDatabase();
    return database.get("blobs", id);
  });
}

export async function getBlobsByTrack(trackId: string): Promise<BlobRecord[]> {
  return runStorageOperation("getBlobsByTrack", async () => {
    const database = await openMusicDatabase();
    return database.getAllFromIndex("blobs", "trackId", trackId);
  });
}

export async function getBlobsByKind(kind: BlobKind): Promise<BlobRecord[]> {
  return runStorageOperation("getBlobsByKind", async () => {
    const database = await openMusicDatabase();
    return database.getAllFromIndex("blobs", "kind", kind);
  });
}
