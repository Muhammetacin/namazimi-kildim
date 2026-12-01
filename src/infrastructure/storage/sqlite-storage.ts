import {
  StorageError,
  type Storage,
  type StorageErrorKind,
} from '../../application/storage';
import {
  compareRecords,
  decodePrayerRecord,
  type PrayerRecord,
} from '../../domain/prayer-record';
import { parseLocalDate } from '../../domain/local-date';
import { PRAYERS } from '../../domain/prayer';
import {
  ABDEST_KEY,
  ONBOARDING_KEY,
  PREFERENCES_TABLE,
  RECORDS_TABLE,
  SETTINGS_KEY,
  migrationsToRun,
} from './schema';

export type SqlParam = string | number | null;

/** The subset of the expo-sqlite async API this adapter uses. */
export type SqliteExecutor = {
  execAsync(source: string): Promise<void>;
  runAsync(source: string, params: SqlParam[]): Promise<{ changes: number }>;
  getAllAsync<T>(source: string, params: SqlParam[]): Promise<T[]>;
  getFirstAsync<T>(source: string, params: SqlParam[]): Promise<T | null>;
};

export type SqliteDriver = SqliteExecutor & {
  withExclusiveTransactionAsync(
    task: (txn: SqliteExecutor) => Promise<void>,
  ): Promise<void>;
  closeAsync(): Promise<void>;
};

export type SqliteMigration = {
  readonly version: number;
  up(txn: SqliteExecutor): Promise<void>;
};

/** Every statement is idempotent so a re-run migration is harmless. */
export const SQLITE_MIGRATIONS: readonly SqliteMigration[] = [
  {
    version: 1,
    async up(txn) {
      const prayers = PRAYERS.map((prayer) => `'${prayer}'`).join(', ');
      await txn.execAsync(`
        CREATE TABLE IF NOT EXISTS ${RECORDS_TABLE} (
          date TEXT NOT NULL CHECK (length(date) = 10),
          prayer TEXT NOT NULL CHECK (prayer IN (${prayers})),
          recorded_at TEXT NOT NULL,
          PRIMARY KEY (date, prayer)
        ) WITHOUT ROWID;
        CREATE TABLE IF NOT EXISTS ${PREFERENCES_TABLE} (
          key TEXT PRIMARY KEY NOT NULL,
          value TEXT NOT NULL
        );
      `);
    },
  },
];

export function mapSqliteError(
  error: unknown,
  fallback: StorageErrorKind,
): StorageError {
  if (error instanceof StorageError) return error;
  const message = String(
    (error as { message?: unknown } | null)?.message ?? error,
  );
  if (/SQLITE_FULL|disk is full/i.test(message)) {
    return new StorageError('quota', error);
  }
  if (/SQLITE_CORRUPT|SQLITE_NOTADB|malformed|not a database/i.test(message)) {
    return new StorageError('corrupt', error);
  }
  if (/SQLITE_CANTOPEN|unable to open|SQLITE_IOERR|readonly/i.test(message)) {
    return new StorageError('unavailable', error);
  }
  return new StorageError(fallback, error);
}

async function migrate(
  db: SqliteDriver,
  migrations: readonly SqliteMigration[],
): Promise<void> {
  // One exclusive transaction: either every pending migration and the version
  // bump are committed, or nothing changes.
  await db.withExclusiveTransactionAsync(async (txn) => {
    await txn.execAsync(
      `CREATE TABLE IF NOT EXISTS schema_version (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        version INTEGER NOT NULL
      );`,
    );
    const row = await txn.getFirstAsync<{ version: unknown }>(
      'SELECT version FROM schema_version WHERE id = 1',
      [],
    );
    for (const migration of migrationsToRun(
      row ? row.version : 0,
      migrations,
    )) {
      await migration.up(txn);
      await txn.runAsync(
        `INSERT INTO schema_version (id, version) VALUES (1, ?)
         ON CONFLICT (id) DO UPDATE SET version = excluded.version`,
        [migration.version],
      );
    }
  });
}

function decodeJson(raw: string | undefined): unknown {
  if (raw === undefined) return null;
  try {
    return JSON.parse(raw);
  } catch (error) {
    throw new StorageError('corrupt', error);
  }
}

export async function openSqliteStorage(
  open: () => Promise<SqliteDriver>,
  migrations: readonly SqliteMigration[] = SQLITE_MIGRATIONS,
): Promise<Storage> {
  let db: SqliteDriver;
  try {
    db = await open();
  } catch (error) {
    throw mapSqliteError(error, 'unavailable');
  }
  try {
    await migrate(db, migrations);
  } catch (error) {
    await db.closeAsync().catch(() => undefined);
    throw mapSqliteError(error, 'unavailable');
  }

  async function guard<T>(work: () => Promise<T>): Promise<T> {
    try {
      return await work();
    } catch (error) {
      throw mapSqliteError(error, 'unavailable');
    }
  }

  const readPreference = (key: string) =>
    guard(async () => {
      const row = await db.getFirstAsync<{ value: string }>(
        `SELECT value FROM ${PREFERENCES_TABLE} WHERE key = ?`,
        [key],
      );
      return decodeJson(row?.value);
    });

  const writePreference = (key: string, value: unknown) =>
    guard(async () => {
      await db.runAsync(
        `INSERT INTO ${PREFERENCES_TABLE} (key, value) VALUES (?, ?)
         ON CONFLICT (key) DO UPDATE SET value = excluded.value`,
        [key, JSON.stringify(value)],
      );
    });

  return {
    listRecords: (from, to) =>
      guard(async () => {
        const rows = await db.getAllAsync<unknown>(
          `SELECT date, prayer, recorded_at AS recordedAt FROM ${RECORDS_TABLE}
           WHERE date >= ? AND date <= ?`,
          [from, to],
        );
        // Malformed rows are skipped, never deleted.
        return rows
          .map(decodePrayerRecord)
          .filter((record): record is PrayerRecord => record !== null)
          .sort(compareRecords);
      }),
    async putRecord(record) {
      if (!decodePrayerRecord(record)) throw new RangeError('Invalid record');
      return guard(async () => {
        const { changes } = await db.runAsync(
          `INSERT INTO ${RECORDS_TABLE} (date, prayer, recorded_at)
           VALUES (?, ?, ?) ON CONFLICT (date, prayer) DO NOTHING`,
          [record.date, record.prayer, record.recordedAt],
        );
        return changes > 0 ? 'created' : 'exists';
      });
    },
    deleteRecord: (date, prayer) =>
      guard(async () => {
        const { changes } = await db.runAsync(
          `DELETE FROM ${RECORDS_TABLE} WHERE date = ? AND prayer = ?`,
          [date, prayer],
        );
        return changes > 0;
      }),
    earliestRecordDate: () =>
      guard(async () => {
        // Malformed dates are skipped, like everywhere else.
        const rows = await db.getAllAsync<{ date: unknown }>(
          `SELECT DISTINCT date FROM ${RECORDS_TABLE} ORDER BY date LIMIT 16`,
          [],
        );
        for (const row of rows) {
          const date = parseLocalDate(row.date);
          if (date) return date;
        }
        return null;
      }),
    readSettings: () => readPreference(SETTINGS_KEY),
    writeSettings: (settings) => writePreference(SETTINGS_KEY, settings),
    readOnboarding: () => readPreference(ONBOARDING_KEY),
    writeOnboarding: (state) => writePreference(ONBOARDING_KEY, state),
    readAbdest: () => readPreference(ABDEST_KEY),
    writeAbdest: (counts) => writePreference(ABDEST_KEY, counts),
    clearAll: () =>
      guard(() =>
        // One transaction: everything is gone, or nothing is.
        db.withExclusiveTransactionAsync(async (txn) => {
          await txn.runAsync(`DELETE FROM ${RECORDS_TABLE}`, []);
          await txn.runAsync(`DELETE FROM ${PREFERENCES_TABLE}`, []);
        }),
      ),
    async persistence() {
      return 'persistent';
    },
    close: () => guard(() => db.closeAsync()),
  };
}
