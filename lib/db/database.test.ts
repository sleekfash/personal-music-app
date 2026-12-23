import "fake-indexeddb/auto";
import { openDB } from "idb";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { closeMusicDatabase, isIndexedDBAvailable, openMusicDatabase } from "./database";
import { DatabaseOpenError, StorageUnavailableError } from "./errors";
import {
  DATABASE_NAME,
  SCHEMA_VERSION,
  upgradeMusicDatabase,
  type MusicDatabaseSchema,
} from "./schema";
import { resetMusicDatabaseForTest } from "./test-utils";

const EXPECTED_STORES = [
  "albums",
  "artists",
  "blobs",
  "favorites",
  "history",
  "playlists",
  "settings",
  "tracks",
];

beforeEach(async () => {
  vi.unstubAllGlobals();
  await resetMusicDatabaseForTest();
});

afterEach(async () => {
  vi.unstubAllGlobals();
  await resetMusicDatabaseForTest();
});

describe("music database", () => {
  it("opens with schema version 1 and creates the approved stores and indexes", async () => {
    const db = await openMusicDatabase();

    expect(db.name).toBe(DATABASE_NAME);
    expect(db.version).toBe(SCHEMA_VERSION);
    expect(Array.from(db.objectStoreNames).sort()).toEqual(EXPECTED_STORES);

    expect(Array.from(db.transaction("tracks").store.indexNames).sort()).toEqual([
      "albumId",
      "artistId",
      "createdAt",
      "source",
    ]);
    expect(Array.from(db.transaction("blobs").store.indexNames).sort()).toEqual(["kind", "trackId"]);
    expect(Array.from(db.transaction("artists").store.indexNames).sort()).toEqual(["nameLower"]);
    expect(Array.from(db.transaction("albums").store.indexNames).sort()).toEqual(["artistId", "titleLower"]);
    expect(Array.from(db.transaction("playlists").store.indexNames).sort()).toEqual(["updatedAt"]);
    expect(Array.from(db.transaction("favorites").store.indexNames).sort()).toEqual(["addedAt"]);
    expect(Array.from(db.transaction("history").store.indexNames).sort()).toEqual(["playedAt", "trackId"]);
    expect(Array.from(db.transaction("settings").store.indexNames)).toEqual([]);

    expect(await db.get("settings", "schemaVersion")).toEqual({ key: "schemaVersion", value: 1 });
  });

  it("rolls back a failed version-1 upgrade and reopens with the full schema", async () => {
    const originalCreateObjectStore = IDBDatabase.prototype.createObjectStore;
    const createObjectStoreSpy = vi
      .spyOn(IDBDatabase.prototype, "createObjectStore")
      .mockImplementation(function (
        this: IDBDatabase,
        name: string,
        options?: IDBObjectStoreParameters,
      ) {
        if (name === "albums") {
          throw new Error("Injected version-1 upgrade failure");
        }
        return originalCreateObjectStore.call(this, name, options);
      });

    try {
      await expect(
        openDB<MusicDatabaseSchema>(DATABASE_NAME, SCHEMA_VERSION, {
          upgrade(database, oldVersion, newVersion, transaction) {
            void transaction.done.catch(() => undefined);
            upgradeMusicDatabase(database, oldVersion, newVersion, transaction);
          },
        }),
      ).rejects.toMatchObject({ name: "AbortError" });
    } finally {
      createObjectStoreSpy.mockRestore();
    }

    const reopened = await openMusicDatabase();
    expect(reopened.version).toBe(SCHEMA_VERSION);
    expect(Array.from(reopened.objectStoreNames).sort()).toEqual(EXPECTED_STORES);
    expect(await reopened.get("settings", "schemaVersion")).toEqual({
      key: "schemaVersion",
      value: 1,
    });
  });

  it("reuses one open connection across calls", async () => {
    const first = await openMusicDatabase();
    const second = await openMusicDatabase();

    expect(second).toBe(first);
  });

  it("reopens existing data without re-running the upgrade", async () => {
    const first = await openMusicDatabase();
    await first.put("settings", { key: "reopen-check", value: "kept" });
    await closeMusicDatabase();

    const reopened = await openMusicDatabase();

    expect(reopened).not.toBe(first);
    expect(reopened.version).toBe(SCHEMA_VERSION);
    expect(await reopened.get("settings", "reopen-check")).toEqual({ key: "reopen-check", value: "kept" });
  });

  it("reports a missing IndexedDB environment explicitly", async () => {
    await closeMusicDatabase();
    vi.stubGlobal("indexedDB", undefined);

    expect(isIndexedDBAvailable()).toBe(false);
    await expect(openMusicDatabase()).rejects.toBeInstanceOf(StorageUnavailableError);
    await expect(openMusicDatabase()).rejects.toMatchObject({ operation: "openMusicDatabase" });
  });

  it("wraps database opening failures and clears the failed connection attempt", async () => {
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.open(DATABASE_NAME, SCHEMA_VERSION + 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore("futureStore");
      };
      request.onsuccess = () => {
        request.result.close();
        resolve();
      };
      request.onerror = () => reject(request.error ?? new Error("Could not create the future database."));
    });

    await expect(openMusicDatabase()).rejects.toBeInstanceOf(DatabaseOpenError);
    await expect(openMusicDatabase()).rejects.toMatchObject({ operation: "openMusicDatabase" });

    // A second call should reuse the same pending failure, not create a second request.
    await expect(openMusicDatabase()).rejects.toMatchObject({ operation: "openMusicDatabase" });
  });

  it("recovers after a failed open once the conflicting database is removed", async () => {
    // Create a database with a higher version so the version-1 open fails.
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.open(DATABASE_NAME, SCHEMA_VERSION + 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore("futureStore");
      };
      request.onsuccess = () => {
        request.result.close();
        resolve();
      };
      request.onerror = () => reject(request.error ?? new Error("Could not create the future database."));
    });

    // The version-1 open now fails.
    await expect(openMusicDatabase()).rejects.toBeInstanceOf(DatabaseOpenError);

    // Remove the conflicting database.
    await resetMusicDatabaseForTest();

    // The next open starts fresh and succeeds.
    const db = await openMusicDatabase();
    expect(db.version).toBe(SCHEMA_VERSION);
    expect(Array.from(db.objectStoreNames)).toContain("settings");
  });

  it("shares one pending open across concurrent callers", async () => {
    const first = openMusicDatabase();
    const second = openMusicDatabase();

    const dbFirst = await first;
    const dbSecond = await second;

    expect(dbSecond).toBe(dbFirst);
  });

  it("keeps existing data after a connection terminates and reopens", async () => {
    const first = await openMusicDatabase();
    await first.put("settings", { key: "keep-me", value: true });

    await closeMusicDatabase();

    const reopened = await openMusicDatabase();
    expect(await reopened.get("settings", "keep-me")).toEqual({ key: "keep-me", value: true });
  });
});
