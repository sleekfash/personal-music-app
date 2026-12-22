import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  createBlobRecord,
  createTrackRecord,
  deleteTrackRecord,
  getBlobRecord,
  getBlobsByKind,
  getBlobsByTrack,
  getTrackRecord,
  getTracksByAlbum,
  getTracksByArtist,
  updateTrackRecord,
} from "./repository";
import type { BlobRecord, TrackRecord } from "./schema";
import { RecordNotFoundError, StorageOperationError } from "./errors";
import { resetMusicDatabaseForTest } from "./test-utils";

const CREATED_AT = "2026-12-20T00:00:00.000Z";
const UPDATED_AT = "2026-12-20T01:00:00.000Z";

function makeTrack(overrides: Partial<TrackRecord> = {}): TrackRecord {
  return {
    id: "tr-test-1",
    title: "Test Track",
    artistId: "ar-test",
    albumId: "al-test",
    artistName: "Test Artist",
    albumTitle: "Test Album",
    genre: "Test Genre",
    durationSec: 180,
    trackNo: 1,
    createdAt: CREATED_AT,
    updatedAt: CREATED_AT,
    source: "imported",
    blobId: "bl-audio-1",
    mimeType: "audio/wav",
    fileName: "test.wav",
    sizeBytes: 16,
    coverBlobId: "bl-cover-1",
    ...overrides,
  };
}

beforeEach(async () => {
  await resetMusicDatabaseForTest();
});

afterEach(async () => {
  await resetMusicDatabaseForTest();
});

describe("track repository", () => {
  it("creates, reads, updates and deletes a track record", async () => {
    const track = makeTrack();

    await createTrackRecord(track);
    expect(await getTrackRecord(track.id)).toEqual(track);

    const updated = await updateTrackRecord(track.id, {
      title: "Updated Track",
      durationSec: 200,
      updatedAt: UPDATED_AT,
    });

    expect(updated).toMatchObject({
      ...track,
      title: "Updated Track",
      durationSec: 200,
      updatedAt: UPDATED_AT,
    });
    expect(await getTrackRecord(track.id)).toEqual(updated);

    expect(await deleteTrackRecord(track.id)).toBe(true);
    expect(await getTrackRecord(track.id)).toBeUndefined();
    expect(await deleteTrackRecord(track.id)).toBe(false);
    await expect(updateTrackRecord("tr-missing", { title: "Missing" })).rejects.toBeInstanceOf(
      RecordNotFoundError,
    );
  });

  it("retrieves tracks through the artistId and albumId indexes", async () => {
    await createTrackRecord(makeTrack({ id: "tr-1", artistId: "ar-a", albumId: "al-1" }));
    await createTrackRecord(makeTrack({ id: "tr-2", artistId: "ar-a", albumId: "al-2" }));
    await createTrackRecord(makeTrack({ id: "tr-3", artistId: "ar-b", albumId: "al-1" }));

    expect((await getTracksByArtist("ar-a")).map((track) => track.id).sort()).toEqual(["tr-1", "tr-2"]);
    expect((await getTracksByAlbum("al-1")).map((track) => track.id).sort()).toEqual(["tr-1", "tr-3"]);
    expect(await getTracksByArtist("ar-none")).toEqual([]);
  });

  it("wraps a failed write operation without leaving a partial record", async () => {
    await createTrackRecord(makeTrack());

    await expect(
      createTrackRecord(makeTrack({ title: "Duplicate ID must fail" })),
    ).rejects.toMatchObject({
      name: "StorageOperationError",
      operation: "createTrackRecord",
    });

    const stored = await getTrackRecord("tr-test-1");
    expect(stored?.title).toBe("Test Track");
    expect(await getTracksByArtist("ar-test")).toHaveLength(1);
  });
});

describe("blob repository", () => {
  it("stores and retrieves Blob data through the trackId and kind indexes", async () => {
    const audioBytes = "fake audio bytes";
    const audioBlob = new Blob([audioBytes], { type: "audio/wav" });
    const audioRecord: BlobRecord = {
      id: "bl-audio-1",
      kind: "audio",
      trackId: "tr-test-1",
      mimeType: audioBlob.type,
      size: audioBlob.size,
      data: audioBlob,
      createdAt: CREATED_AT,
    };
    const coverBlob = new Blob(["fake cover bytes"], { type: "image/jpeg" });
    const coverRecord: BlobRecord = {
      id: "bl-cover-1",
      kind: "cover",
      mimeType: coverBlob.type,
      size: coverBlob.size,
      data: coverBlob,
      createdAt: CREATED_AT,
    };

    await createBlobRecord(audioRecord);
    await createBlobRecord(coverRecord);

    const retrieved = await getBlobRecord(audioRecord.id);
    expect(retrieved).toBeDefined();
    expect(retrieved?.data).toBeInstanceOf(Blob);
    expect(retrieved?.data.type).toBe("audio/wav");
    expect(retrieved?.data.size).toBe(audioBlob.size);
    expect(await retrieved?.data.text()).toBe(audioBytes);
    expect(retrieved?.size).toBe(audioBlob.size);

    expect((await getBlobsByTrack("tr-test-1")).map((record) => record.id)).toEqual(["bl-audio-1"]);
    expect((await getBlobsByKind("audio")).map((record) => record.id)).toEqual(["bl-audio-1"]);
    expect((await getBlobsByKind("cover")).map((record) => record.id)).toEqual(["bl-cover-1"]);
  });
});
