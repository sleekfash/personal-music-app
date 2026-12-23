import { openDB, type IDBPDatabase } from "idb";
import { DatabaseOpenError, StorageError, StorageUnavailableError } from "./errors";
import {
  DATABASE_NAME,
  SCHEMA_VERSION,
  upgradeMusicDatabase,
  type MusicDatabaseSchema,
} from "./schema";

export type MusicDatabase = IDBPDatabase<MusicDatabaseSchema>;

let databasePromise: Promise<MusicDatabase> | null = null;

export function isIndexedDBAvailable(): boolean {
  return typeof globalThis.indexedDB?.open === "function";
}

async function openWithSchema(): Promise<MusicDatabase> {
  return openDB<MusicDatabaseSchema>(DATABASE_NAME, SCHEMA_VERSION, {
    upgrade: upgradeMusicDatabase,
    blocking() {
      void closeMusicDatabase();
    },
    blocked() {
      void closeMusicDatabase();
      const pending = databasePromise;
      databasePromise = null;
      if (pending) {
        pending.catch(() => undefined);
      }
      throw new DatabaseOpenError("openMusicDatabase", new Error("The local music database is blocked by another connection."));
    },
    terminated() {
      databasePromise = null;
    },
  });
}

export async function openMusicDatabase(): Promise<MusicDatabase> {
  if (!isIndexedDBAvailable()) {
    throw new StorageUnavailableError("openMusicDatabase");
  }

  if (!databasePromise) {
    databasePromise = openWithSchema().catch((error: unknown) => {
      databasePromise = null;
      if (error instanceof StorageError) {
        throw error;
      }
      throw new DatabaseOpenError("openMusicDatabase", error);
    });
  }

  return databasePromise;
}

export async function closeMusicDatabase(): Promise<void> {
  const pending = databasePromise;
  databasePromise = null;
  if (!pending) {
    return;
  }

  try {
    const database = await pending;
    database.close();
  } catch {
    // Opening already failed. The original open error is returned to its callers.
  }
}
