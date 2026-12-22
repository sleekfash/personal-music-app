import { closeMusicDatabase } from "./database";
import { DATABASE_NAME } from "./schema";

export async function resetMusicDatabaseForTest(): Promise<void> {
  await closeMusicDatabase();
  await new Promise<void>((resolve, reject) => {
    const request = indexedDB.deleteDatabase(DATABASE_NAME);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error ?? new Error("Could not delete the test database."));
    request.onblocked = () => reject(new Error("Test database deletion was blocked."));
  });
}
