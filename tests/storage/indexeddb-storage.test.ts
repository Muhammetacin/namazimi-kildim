import { IDBFactory, IDBKeyRange, IDBObjectStore } from 'fake-indexeddb';
import { localDate } from '../../src/domain/local-date';
import { DEFAULT_SETTINGS } from '../../src/domain/settings';
import {
  INDEXEDDB_MIGRATIONS,
  INDEXEDDB_NAME,
  mapIndexedDbError,
  openIndexedDbStorage,
  type IndexedDbMigration,
  type IndexedDbOptions,
} from '../../src/infrastructure/storage/indexeddb-storage';
import { record } from './contract';

const d = localDate;

const v2: IndexedDbMigration = {
  version: 2,
  up(db) {
    if (!db.objectStoreNames.contains('v2_marker'))
      db.createObjectStore('v2_marker');
  },
};

function rawOpen(factory: IDBFactory): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = factory.open(INDEXEDDB_NAME);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function inspect(factory: IDBFactory) {
  const db = await rawOpen(factory);
  const result = {
    version: db.version,
    stores: [...db.objectStoreNames].sort(),
  };
  db.close();
  return result;
}

const open = (factory: IDBFactory, extra: IndexedDbOptions = {}) =>
  openIndexedDbStorage({ factory, keyRange: IDBKeyRange, ...extra });

async function seed(factory: IDBFactory, migrations = INDEXEDDB_MIGRATIONS) {
  const storage = await open(factory, { migrations });
  await storage.putRecord(record('2026-11-28', 'fajr'));
  await storage.writeSettings(DEFAULT_SETTINGS);
  await storage.close();
}

async function expectSeedIntact(
  factory: IDBFactory,
  migrations = INDEXEDDB_MIGRATIONS,
) {
  const storage = await open(factory, { migrations });
  await expect(
    storage.listRecords(d('2026-11-28'), d('2026-11-28')),
  ).resolves.toEqual([record('2026-11-28', 'fajr')]);
  await expect(storage.readSettings()).resolves.toEqual(DEFAULT_SETTINGS);
  await storage.close();
}

afterEach(() => jest.restoreAllMocks());

describe('IndexedDB schema and migrations', () => {
  test('creates the latest schema in an empty database', async () => {
    const factory = new IDBFactory();
    await (await open(factory)).close();
    expect(await inspect(factory)).toEqual({
      version: INDEXEDDB_MIGRATIONS.length,
      stores: ['prayer_records', 'preferences'],
    });
  });

  test('re-running a migration on an existing schema is safe', async () => {
    const factory = new IDBFactory();
    await seed(factory);
    const rerun: IndexedDbMigration = {
      version: 2,
      up: INDEXEDDB_MIGRATIONS[0].up,
    };
    await expectSeedIntact(factory, [...INDEXEDDB_MIGRATIONS, rerun]);
  });

  test('upgrades from an intermediate version without losing data', async () => {
    const factory = new IDBFactory();
    await seed(factory);
    await expectSeedIntact(factory, [...INDEXEDDB_MIGRATIONS, v2]);
    expect(await inspect(factory)).toEqual({
      version: 2,
      stores: ['prayer_records', 'preferences', 'v2_marker'],
    });
  });

  test('a failing migration aborts the whole upgrade', async () => {
    const factory = new IDBFactory();
    await seed(factory);
    const broken: IndexedDbMigration = {
      version: 2,
      up(db) {
        db.createObjectStore('half_done');
        throw new Error('boom');
      },
    };
    await expect(
      open(factory, { migrations: [...INDEXEDDB_MIGRATIONS, broken] }),
    ).rejects.toMatchObject({ name: 'StorageError' });
    expect(await inspect(factory)).toEqual({
      version: 1,
      stores: ['prayer_records', 'preferences'],
    });
    await expectSeedIntact(factory);
  });

  test('a newer schema version fails safely and keeps the data', async () => {
    const factory = new IDBFactory();
    await seed(factory, [...INDEXEDDB_MIGRATIONS, v2]);
    await expect(open(factory)).rejects.toMatchObject({
      kind: 'unsupportedVersion',
    });
    await expectSeedIntact(factory, [...INDEXEDDB_MIGRATIONS, v2]);
  });
});

describe('IndexedDB failures', () => {
  test('missing IndexedDB (disabled storage) is unavailable', async () => {
    await expect(
      openIndexedDbStorage({ factory: undefined, keyRange: IDBKeyRange }),
    ).rejects.toMatchObject({ kind: 'unavailable' });
  });

  test('private browsing refusal is unavailable', async () => {
    const factory = {
      open() {
        throw new DOMException(
          'A mutation operation was attempted',
          'InvalidStateError',
        );
      },
    } as unknown as IDBFactory;
    await expect(open(factory)).rejects.toMatchObject({ kind: 'unavailable' });
  });

  test('a full quota is reported and earlier records survive', async () => {
    const factory = new IDBFactory();
    await seed(factory);
    const storage = await open(factory);
    jest.spyOn(IDBObjectStore.prototype, 'add').mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    });
    jest.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    });
    const error = await storage
      .putRecord(record('2026-11-29', 'dhuhr'))
      .catch((e: unknown) => e);
    expect(error).toMatchObject({ kind: 'quota' });
    expect(String((error as Error).message)).not.toMatch(/2026|dhuhr/);
    await expect(storage.writeSettings(DEFAULT_SETTINGS)).rejects.toMatchObject(
      {
        kind: 'quota',
      },
    );
    jest.restoreAllMocks();
    await expect(
      storage.listRecords(d('2026-11-01'), d('2026-11-30')),
    ).resolves.toEqual([record('2026-11-28', 'fajr')]);
    await storage.close();
  });

  test('malformed entries are skipped, not deleted', async () => {
    const factory = new IDBFactory();
    await seed(factory);
    const db = await rawOpen(factory);
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('prayer_records', 'readwrite');
      tx.objectStore('prayer_records').put({
        date: '2026-11-28',
        prayer: 'isha',
        recordedAt: 7,
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    const storage = await open(factory);
    await expect(
      storage.listRecords(d('2026-11-28'), d('2026-11-28')),
    ).resolves.toEqual([record('2026-11-28', 'fajr')]);
    await storage.close();
  });

  test('maps DOMException names to storage error kinds', () => {
    const kind = (name: string) =>
      mapIndexedDbError(new DOMException('x', name), 'corrupt').kind;
    expect(kind('QuotaExceededError')).toBe('quota');
    expect(kind('VersionError')).toBe('unsupportedVersion');
    expect(kind('SecurityError')).toBe('unavailable');
    expect(kind('InvalidStateError')).toBe('unavailable');
    expect(kind('DataError')).toBe('corrupt');
  });
});

describe('IndexedDB persistence (Safari ITP)', () => {
  const persistence = async (
    storageManager: IndexedDbOptions['storageManager'],
  ) => {
    const storage = await open(new IDBFactory(), { storageManager });
    const result = await storage.persistence();
    await storage.close();
    return result;
  };

  test('requests persistent storage once and reports the outcome', async () => {
    const persist = jest.fn(async () => true);
    await expect(
      persistence({ persisted: async () => false, persist }),
    ).resolves.toBe('persistent');
    expect(persist).toHaveBeenCalledTimes(1);
  });

  test('does not ask again when already persisted', async () => {
    const persist = jest.fn(async () => true);
    await expect(
      persistence({ persisted: async () => true, persist }),
    ).resolves.toBe('persistent');
    expect(persist).not.toHaveBeenCalled();
  });

  test('falls back to best-effort when denied, failing or unsupported', async () => {
    await expect(persistence({ persist: async () => false })).resolves.toBe(
      'best-effort',
    );
    await expect(
      persistence({
        persist: async () => {
          throw new Error('denied');
        },
      }),
    ).resolves.toBe('best-effort');
    await expect(persistence({})).resolves.toBe('best-effort');
  });
});
