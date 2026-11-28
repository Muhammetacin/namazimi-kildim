import type { Storage } from '../../application/storage';
import { openIndexedDbStorage } from './indexeddb-storage';

/** Web/PWA storage. Native builds use open-storage.ts (SQLite). */
export function openAppStorage(): Promise<Storage> {
  return openIndexedDbStorage();
}
