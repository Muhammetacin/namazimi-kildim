import {
  StorageError,
  type Storage,
  type StorageErrorKind,
  type StoragePersistence,
} from '../../application/storage';
import { parseLocalDate, type LocalDate } from '../../domain/local-date';
import {
  compareRecords,
  decodePrayerRecord,
  type PrayerRecord,
} from '../../domain/prayer-record';
import {
  ABDEST_KEY,
  ONBOARDING_KEY,
  PREFERENCES_TABLE,
  RECORDS_TABLE,
  SETTINGS_KEY,
  migrationsToRun,
} from './schema';

export const INDEXEDDB_NAME = 'namazimi-kildim';
const BY_DATE = 'by_date';

/** Runs inside the `versionchange` transaction; must be idempotent. */
export type IndexedDbMigration = {
  readonly version: number;
  up(db: IDBDatabase, tx: IDBTransaction): void;
};

/**
 * IndexedDB's own database version is the schema version, so a database
 * written by a newer app fails to open with VersionError and is left intact.
 */
export const INDEXEDDB_MIGRATIONS: readonly IndexedDbMigration[] = [
  {
    version: 1,
    up(db, tx) {
      const records = db.objectStoreNames.contains(RECORDS_TABLE)
        ? tx.objectStore(RECORDS_TABLE)
        : db.createObjectStore(RECORDS_TABLE, { keyPath: ['date', 'prayer'] });
      if (!records.indexNames.contains(BY_DATE)) {
        records.createIndex(BY_DATE, 'date');
      }
      if (!db.objectStoreNames.contains(PREFERENCES_TABLE)) {
        db.createObjectStore(PREFERENCES_TABLE, { keyPath: 'key' });
      }
    },
  },
];

type StorageManagerLike = {
  persist?: () => Promise<boolean>;
  persisted?: () => Promise<boolean>;
};

export type IndexedDbOptions = {
  factory?: IDBFactory;
  keyRange?: typeof IDBKeyRange;
  storageManager?: StorageManagerLike;
  name?: string;
  migrations?: readonly IndexedDbMigration[];
};

export function mapIndexedDbError(
  error: unknown,
  fallback: StorageErrorKind,
): StorageError {
  if (error instanceof StorageError) return error;
  const name = (error as { name?: unknown } | null)?.name;
  switch (name) {
    case 'QuotaExceededError':
      return new StorageError('quota', error);
    case 'VersionError':
      return new StorageError('unsupportedVersion', error);
    case 'DataCloneError':
    case 'DataError':
      return new StorageError('corrupt', error);
    case 'InvalidStateError':
    case 'SecurityError':
    case 'UnknownError':
    case 'NotFoundError':
    case 'AbortError':
      return new StorageError('unavailable', error);
    default:
      return new StorageError(fallback, error);
  }
}

function defaultFactory(): IDBFactory | undefined {
  try {
    // Accessing indexedDB can throw SecurityError when storage is disabled.
    return globalThis.indexedDB ?? undefined;
  } catch {
    return undefined;
  }
}

function defaultStorageManager(): StorageManagerLike | undefined {
  try {
    return (
      globalThis.navigator as { storage?: StorageManagerLike } | undefined
    )?.storage;
  } catch {
    return undefined;
  }
}

function openDatabase(
  factory: IDBFactory,
  name: string,
  migrations: readonly IndexedDbMigration[],
): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    let upgradeError: unknown = null;
    let request: IDBOpenDBRequest;
    try {
      request = factory.open(name, migrations.length);
    } catch (error) {
      reject(mapIndexedDbError(error, 'unavailable'));
      return;
    }
    request.onupgradeneeded = (event) => {
      const tx = request.transaction;
      try {
        if (!tx) throw new StorageError('unavailable');
        for (const migration of migrationsToRun(event.oldVersion, migrations)) {
          migration.up(request.result, tx);
        }
      } catch (error) {
        upgradeError = error;
        tx?.abort();
      }
    };
    request.onsuccess = () => {
      const db = request.result;
      // Let a newer tab upgrade instead of being blocked forever.
      db.onversionchange = () => db.close();
      resolve(db);
    };
    request.onerror = (event) => {
      event.preventDefault?.();
      reject(mapIndexedDbError(upgradeError ?? request.error, 'unavailable'));
    };
  });
}

export async function openIndexedDbStorage(
  options: IndexedDbOptions = {},
): Promise<Storage> {
  const factory = options.factory ?? defaultFactory();
  const keyRange = options.keyRange ?? globalThis.IDBKeyRange;
  if (!factory || !keyRange) throw new StorageError('unavailable');
  const migrations = options.migrations ?? INDEXEDDB_MIGRATIONS;
  const db = await openDatabase(
    factory,
    options.name ?? INDEXEDDB_NAME,
    migrations,
  );
  const storageManager = options.storageManager ?? defaultStorageManager();

  // Safari may evict storage of sites that are not installed (ITP). Ask for
  // persistent storage; failure is not an error, the UI suggests an export.
  const persistence: Promise<StoragePersistence> = (async () => {
    try {
      if (await storageManager?.persisted?.()) return 'persistent';
      if (await storageManager?.persist?.()) return 'persistent';
    } catch {
      // Unsupported or denied: fall through.
    }
    return 'best-effort';
  })();

  type Step<T> = {
    set(value: T): void;
    /** Wraps a request callback so an exception aborts with its cause. */
    on(callback: () => void): () => void;
  };

  function transact<T>(
    stores: string[],
    mode: IDBTransactionMode,
    work: (tx: IDBTransaction, step: Step<T>) => void,
  ): Promise<T> {
    return new Promise((resolve, reject) => {
      let tx: IDBTransaction;
      let result: T;
      let failure: unknown = null;
      try {
        tx = db.transaction(stores, mode);
      } catch (error) {
        reject(mapIndexedDbError(error, 'unavailable'));
        return;
      }
      const fail = (error: unknown) => {
        failure = error;
        try {
          tx.abort();
        } catch {
          reject(mapIndexedDbError(error, 'unavailable'));
        }
      };
      tx.oncomplete = () => resolve(result);
      tx.onabort = () => {
        reject(mapIndexedDbError(failure ?? tx.error, 'unavailable'));
      };
      const step: Step<T> = {
        set(value) {
          result = value;
        },
        on(callback) {
          return () => {
            try {
              callback();
            } catch (error) {
              fail(error);
            }
          };
        },
      };
      try {
        work(tx, step);
      } catch (error) {
        fail(error);
      }
    });
  }

  const readPreference = (key: string) =>
    transact<unknown>([PREFERENCES_TABLE], 'readonly', (tx, step) => {
      const request = tx.objectStore(PREFERENCES_TABLE).get(key);
      request.onsuccess = step.on(() => {
        const row = request.result as { value?: unknown } | undefined;
        step.set(row === undefined ? null : (row.value ?? null));
      });
    });

  const writePreference = (key: string, value: unknown) =>
    transact<void>([PREFERENCES_TABLE], 'readwrite', (tx) => {
      tx.objectStore(PREFERENCES_TABLE).put({ key, value });
    });

  return {
    listRecords: (from, to) =>
      transact<PrayerRecord[]>([RECORDS_TABLE], 'readonly', (tx, step) => {
        const request = tx
          .objectStore(RECORDS_TABLE)
          .index(BY_DATE)
          .getAll(keyRange.bound(from, to));
        request.onsuccess = step.on(() => {
          // Malformed entries are skipped, never deleted.
          step.set(
            (request.result as unknown[])
              .map(decodePrayerRecord)
              .filter((record): record is PrayerRecord => record !== null)
              .sort(compareRecords),
          );
        });
      }),
    async putRecord(record) {
      if (!decodePrayerRecord(record)) throw new RangeError('Invalid record');
      const { date, prayer, recordedAt } = record;
      return transact([RECORDS_TABLE], 'readwrite', (tx, step) => {
        const store = tx.objectStore(RECORDS_TABLE);
        // Check and insert in one readwrite transaction: no duplicate even
        // for concurrent taps.
        const existing = store.count([date, prayer]);
        existing.onsuccess = step.on(() => {
          if (existing.result > 0) {
            step.set('exists');
            return;
          }
          store.add({ date, prayer, recordedAt });
          step.set('created');
        });
      });
    },
    deleteRecord: (date, prayer) =>
      transact<boolean>([RECORDS_TABLE], 'readwrite', (tx, step) => {
        const store = tx.objectStore(RECORDS_TABLE);
        const existing = store.count([date, prayer]);
        existing.onsuccess = step.on(() => {
          step.set(existing.result > 0);
          if (existing.result > 0) store.delete([date, prayer]);
        });
      }),
    earliestRecordDate: () =>
      transact<LocalDate | null>([RECORDS_TABLE], 'readonly', (tx, step) => {
        step.set(null);
        const cursor = tx
          .objectStore(RECORDS_TABLE)
          .index(BY_DATE)
          .openCursor();
        cursor.onsuccess = step.on(() => {
          const current = cursor.result;
          if (!current) return;
          const date = parseLocalDate(
            (current.value as { date?: unknown }).date,
          );
          if (date) step.set(date);
          else current.continue(); // skip malformed entries
        });
      }),
    readSettings: () => readPreference(SETTINGS_KEY),
    writeSettings: (settings) => writePreference(SETTINGS_KEY, settings),
    readOnboarding: () => readPreference(ONBOARDING_KEY),
    writeOnboarding: (state) => writePreference(ONBOARDING_KEY, state),
    readAbdest: () => readPreference(ABDEST_KEY),
    writeAbdest: (counts) => writePreference(ABDEST_KEY, counts),
    clearAll: () =>
      transact<void>([RECORDS_TABLE, PREFERENCES_TABLE], 'readwrite', (tx) => {
        tx.objectStore(RECORDS_TABLE).clear();
        tx.objectStore(PREFERENCES_TABLE).clear();
      }),
    persistence: () => persistence,
    async close() {
      db.close();
    },
  };
}
