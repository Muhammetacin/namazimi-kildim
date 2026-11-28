import { openDatabaseAsync } from 'expo-sqlite';
import type { Storage } from '../../application/storage';
import { openSqliteStorage } from './sqlite-storage';

export const SQLITE_DATABASE_NAME = 'namazimi-kildim.db';

/** Native (iOS/Android) storage. The web build uses open-storage.web.ts. */
export function openAppStorage(): Promise<Storage> {
  return openSqliteStorage(() => openDatabaseAsync(SQLITE_DATABASE_NAME));
}
