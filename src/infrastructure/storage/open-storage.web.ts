import type { Storage } from '../../application/storage';
import { INDEXEDDB_NAME, openIndexedDbStorage } from './indexeddb-storage';

/**
 * Web/PWA storage. Native builds use open-storage.ts (SQLite). The preview
 * build shares the origin with the released app, so it keeps its data in a
 * database of its own.
 */
export function openAppStorage(): Promise<Storage> {
  const preview = process.env.EXPO_PUBLIC_APP_VARIANT === 'preview';
  return openIndexedDbStorage(
    preview ? { name: `${INDEXEDDB_NAME}-preview` } : {},
  );
}
