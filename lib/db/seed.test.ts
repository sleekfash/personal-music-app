import "fake-indexeddb/auto";
import { wrap } from "idb";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SEED } from "@/data/seed";
import { openMusicDatabase } from "./database";
import { bootstrapSeedCatalog, SEED_CATALOG_VERSION, SEED_MARKER_KEY } from "./seed";
import { resetMusicDatabaseForTest } from "./test-utils";

const FIRST_SEED_TIME = "2026-12-20T10:00:00.000Z";
const LATER_SEED_TIME = "2026-12-21T10:00:00.000Z";

function injectSeedMarkerWriteFailure(): { restore: () => void; aborted: Promise<void> } {
  const originalPut = IDBObjectStore.prototype.put;
  let markAborted: () => void = () => undefined;
  const aborted = new Promise<void>((resolve) => {
    markAborted = resolve;
  });
  const putSpy = vi
    .spyOn(IDBObjectStore.prototype, "put")
    .mockImplementation(function (this: IDBObjectStore, value: unknown) {
      const record = value as { key?: string };
      if (this.name === "settings" && record.key === SEED_MARKER_KEY) {
        void wrap(this.transaction).done.then(markAborted, markAborted);
        this.transaction.abort();
        throw new Error("Injected seed marker write failure");
      }
      return originalPut.call(this, value);
    });
  return { restore: () => putSpy.mockRestore(), aborted };
}

async function failSeedMarkerWrite(seededAt: string): Promise<void> {
  const failure = injectSeedMarkerWriteFailure();
  try {
    await expect(bootstrapSeedCatalog(seededAt)).rejects.toMatchObject({
      operation: "bootstrapSeedCatalog",
    });
    await failure.aborted;
  } finally {
    failure.restore();
  }
}

beforeEach(async () => {
  await resetMusicDatabaseForTest();
});

afterEach(async () => {
  await resetMusicDatabaseForTest();
});

describe("seed metadata bootstrap", () => {
  it("registers all seed metadata without copying audio into blob storage", async () => {
    const result = await bootstrapSeedCatalog(FIRST_SEED_TIME);

    expect(result).toEqual({
      status: "seeded",
      counts: { artists: 3, albums: 5, tracks: 13 },
    });

    const db = await openMusicDatabase();
    expect(await db.count("artists")).toBe(SEED.artists.length);
    expect(await db.count("albums")).toBe(SEED.albums.length);
    expect(await db.count("tracks")).toBe(SEED.songs.length);
    expect(await db.count("blobs")).toBe(0);

    expect((await db.getAllKeys("tracks")).sort()).toEqual(SEED.songs.map((song) => song.id).sort());

    const track = await db.get("tracks", "sg-first-light");
    expect(track).toMatchObject({
      id: "sg-first-light",
      title: "First Light",
      artistId: "ar-mira-vale",
      albumId: "al-morning-light",
      artistName: "Mira Vale",
      albumTitle: "Morning Light",
      genre: "Ambient",
      durationSec: 8,
      trackNo: 1,
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
      source: "seed",
      staticAudioUrl: "/audio/morning-light.wav",
      staticCoverUrl: "/covers/morning-light.jpg",
    });
    expect(track?.blobId).toBeUndefined();

    for (const seededTrack of await db.getAll("tracks")) {
      expect(seededTrack.source).toBe("seed");
      expect(seededTrack.staticAudioUrl).toMatch(/^\/audio\//);
      expect(seededTrack.blobId).toBeUndefined();
    }

    expect(await db.get("artists", "ar-mira-vale")).toMatchObject({
      id: "ar-mira-vale",
      name: "Mira Vale",
      nameLower: "mira vale",
      source: "seed",
    });
    expect(await db.get("albums", "al-morning-light")).toMatchObject({
      id: "al-morning-light",
      title: "Morning Light",
      titleLower: "morning light",
      artistId: "ar-mira-vale",
      artistName: "Mira Vale",
      staticCoverUrl: "/covers/morning-light.jpg",
      source: "seed",
    });

    expect(await db.get("settings", "schemaVersion")).toEqual({ key: "schemaVersion", value: 1 });
    const marker = await db.get("settings", SEED_MARKER_KEY);
    expect(marker?.value).toMatchObject({
      version: SEED_CATALOG_VERSION,
      seededAt: FIRST_SEED_TIME,
    });
  });

  it("is idempotent and keeps local edits when run again", async () => {
    await bootstrapSeedCatalog(FIRST_SEED_TIME);
    const db = await openMusicDatabase();
    const originalTrack = await db.get("tracks", "sg-first-light");
    expect(originalTrack).toBeDefined();
    await db.put("tracks", { ...originalTrack!, title: "Locally edited title" });
    const firstMarker = await db.get("settings", SEED_MARKER_KEY);

    const result = await bootstrapSeedCatalog(LATER_SEED_TIME);

    expect(result).toEqual({
      status: "already-seeded",
      counts: { artists: 3, albums: 5, tracks: 13 },
    });
    expect(await db.count("artists")).toBe(3);
    expect(await db.count("albums")).toBe(5);
    expect(await db.count("tracks")).toBe(13);
    expect(await db.count("blobs")).toBe(0);
    expect((await db.get("tracks", "sg-first-light"))?.title).toBe("Locally edited title");
    expect(await db.get("settings", SEED_MARKER_KEY)).toEqual(firstMarker);
  });

  it("does not duplicate or overwrite existing records when the seed marker is missing", async () => {
    await bootstrapSeedCatalog(FIRST_SEED_TIME);
    const db = await openMusicDatabase();
    const originalTrack = await db.get("tracks", "sg-first-light");
    expect(originalTrack).toBeDefined();
    await db.put("tracks", { ...originalTrack!, title: "Locally edited title" });
    await db.delete("settings", SEED_MARKER_KEY);

    const result = await bootstrapSeedCatalog(LATER_SEED_TIME);

    expect(result.status).toBe("seeded");
    expect((await db.get("tracks", "sg-first-light"))?.title).toBe("Locally edited title");
    expect(await db.count("artists")).toBe(3);
    expect(await db.count("albums")).toBe(5);
    expect(await db.count("tracks")).toBe(13);
    expect(await db.count("blobs")).toBe(0);
    expect(await db.get("settings", SEED_MARKER_KEY)).toEqual({
      key: SEED_MARKER_KEY,
      value: { version: SEED_CATALOG_VERSION, seededAt: LATER_SEED_TIME },
    });
  });

  it("preserves user-modified seed metadata when bootstrap runs again", async () => {
    await bootstrapSeedCatalog(FIRST_SEED_TIME);
    const db = await openMusicDatabase();
    const originalTrack = await db.get("tracks", "sg-first-light");
    expect(originalTrack).toBeDefined();
    await db.put("tracks", { ...originalTrack!, title: "User-edited title" });
    const originalArtist = await db.get("artists", "ar-mira-vale");
    expect(originalArtist).toBeDefined();
    await db.put("artists", { ...originalArtist!, bio: "Edited bio" });

    await bootstrapSeedCatalog(LATER_SEED_TIME);

    expect((await db.get("tracks", "sg-first-light"))?.title).toBe("User-edited title");
    expect((await db.get("artists", "ar-mira-vale"))?.bio).toBe("Edited bio");
    expect(await db.count("tracks")).toBe(13);
    expect(await db.count("artists")).toBe(3);
  });

  it("rolls back a failed bootstrap and does not leave partial seed data", async () => {
    // The marker write is the last step in the seed transaction.
    await failSeedMarkerWrite(FIRST_SEED_TIME);

    const db = await openMusicDatabase();
    expect(await db.count("artists")).toBe(0);
    expect(await db.count("albums")).toBe(0);
    expect(await db.count("tracks")).toBe(0);
    expect(await db.get("settings", SEED_MARKER_KEY)).toBeUndefined();
  });

  it("retries and succeeds after a failed bootstrap", async () => {
    await failSeedMarkerWrite(FIRST_SEED_TIME);

    const db = await openMusicDatabase();
    expect(await db.count("tracks")).toBe(0);
    expect(await db.get("settings", SEED_MARKER_KEY)).toBeUndefined();

    const result = await bootstrapSeedCatalog(LATER_SEED_TIME);

    expect(result).toEqual({
      status: "seeded",
      counts: { artists: 3, albums: 5, tracks: 13 },
    });
    expect(await db.count("artists")).toBe(3);
    expect(await db.count("albums")).toBe(5);
    expect(await db.count("tracks")).toBe(13);
    expect((await db.getAllKeys("tracks")).sort()).toEqual(
      SEED.songs.map((song) => song.id).sort(),
    );
    expect(await db.get("settings", SEED_MARKER_KEY)).toEqual({
      key: SEED_MARKER_KEY,
      value: { version: SEED_CATALOG_VERSION, seededAt: LATER_SEED_TIME },
    });
  });

  it("handles concurrent bootstrap calls without duplicating records", async () => {
    const results = await Promise.all([
      bootstrapSeedCatalog(FIRST_SEED_TIME),
      bootstrapSeedCatalog(LATER_SEED_TIME),
    ]);

    expect(results.map((result) => result.status).sort()).toEqual(["already-seeded", "seeded"]);

    const db = await openMusicDatabase();
    expect(await db.count("artists")).toBe(3);
    expect(await db.count("albums")).toBe(5);
    expect(await db.count("tracks")).toBe(13);
    expect(await db.count("blobs")).toBe(0);
  });
});
