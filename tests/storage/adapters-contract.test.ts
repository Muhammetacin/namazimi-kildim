import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import {
  createMemoryBackend,
  createMemoryStorage,
} from '../../src/infrastructure/storage/memory-storage';
import { openIndexedDbStorage } from '../../src/infrastructure/storage/indexeddb-storage';
import { openSqliteStorage } from '../../src/infrastructure/storage/sqlite-storage';
import { createSqliteFiles } from '../support/sqljs-driver';
import { scenario, storageContract, type StorageHarness } from './contract';

const harnesses: Record<string, () => Promise<StorageHarness>> = {
  memory: async () => {
    const backend = createMemoryBackend();
    return { open: async () => createMemoryStorage(backend) };
  },
  SQLite: async () => {
    const files = createSqliteFiles();
    return { open: () => openSqliteStorage(() => files.open()) };
  },
  IndexedDB: async () => {
    const factory = new IDBFactory();
    return {
      open: () => openIndexedDbStorage({ factory, keyRange: IDBKeyRange }),
    };
  },
};

for (const [name, harness] of Object.entries(harnesses)) {
  storageContract(name, harness);
}

test('every adapter returns identical results for the same operations', async () => {
  const results: Record<string, unknown> = {};
  for (const [name, createHarness] of Object.entries(harnesses)) {
    const storage = await (await createHarness()).open();
    results[name] = await scenario(storage);
    await storage.close();
  }
  expect(results.SQLite).toEqual(results.memory);
  expect(results.IndexedDB).toEqual(results.memory);
});
