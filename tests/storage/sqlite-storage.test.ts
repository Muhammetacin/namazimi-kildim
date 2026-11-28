import { createSettingsRepository } from '../../src/application/settings-repository';
import { StorageError } from '../../src/application/storage';
import { localDate } from '../../src/domain/local-date';
import { DEFAULT_SETTINGS } from '../../src/domain/settings';
import {
  SQLITE_MIGRATIONS,
  mapSqliteError,
  openSqliteStorage,
  type SqliteDriver,
  type SqliteMigration,
} from '../../src/infrastructure/storage/sqlite-storage';
import { createSqliteFiles, type SqliteFiles } from '../support/sqljs-driver';
import { record } from './contract';

const d = localDate;

const v2: SqliteMigration = {
  version: 2,
  async up(txn) {
    await txn.execAsync('CREATE TABLE IF NOT EXISTS v2_marker (id INTEGER);');
  },
};

async function rawQuery<T>(files: SqliteFiles, sql: string): Promise<T[]> {
  const db = await files.open();
  try {
    return await db.getAllAsync<T>(sql, []);
  } finally {
    await db.closeAsync();
  }
}

async function rawExec(files: SqliteFiles, sql: string) {
  const db = await files.open();
  await db.execAsync(sql);
  await db.closeAsync();
}

const version = async (files: SqliteFiles) =>
  (
    await rawQuery<{ version: number }>(
      files,
      'SELECT version FROM schema_version',
    )
  )[0]?.version;

const tables = async (files: SqliteFiles) =>
  (
    await rawQuery<{ name: string }>(
      files,
      "SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name",
    )
  ).map((row) => row.name);

async function seed(files: SqliteFiles, migrations = SQLITE_MIGRATIONS) {
  const storage = await openSqliteStorage(() => files.open(), migrations);
  await storage.putRecord(record('2026-11-28', 'fajr'));
  await storage.writeSettings(DEFAULT_SETTINGS);
  await storage.close();
}

async function expectSeedIntact(
  files: SqliteFiles,
  migrations = SQLITE_MIGRATIONS,
) {
  const storage = await openSqliteStorage(() => files.open(), migrations);
  await expect(
    storage.listRecords(d('2026-11-28'), d('2026-11-28')),
  ).resolves.toEqual([record('2026-11-28', 'fajr')]);
  await expect(storage.readSettings()).resolves.toEqual(DEFAULT_SETTINGS);
  await storage.close();
}

describe('SQLite schema and migrations', () => {
  test('migrates an empty database to the latest version', async () => {
    const files = createSqliteFiles();
    await (await openSqliteStorage(() => files.open())).close();
    expect(await version(files)).toBe(SQLITE_MIGRATIONS.length);
    expect(await tables(files)).toEqual([
      'prayer_records',
      'preferences',
      'schema_version',
    ]);
  });

  test('stores only date, prayer and recording time per record', async () => {
    const files = createSqliteFiles();
    await seed(files);
    const columns = await rawQuery<{ name: string }>(
      files,
      "SELECT name FROM pragma_table_info('prayer_records')",
    );
    expect(columns.map((c) => c.name)).toEqual([
      'date',
      'prayer',
      'recorded_at',
    ]);
  });

  test('reopening and re-running migrations is safe', async () => {
    const files = createSqliteFiles();
    await seed(files);
    const db = await files.open();
    await SQLITE_MIGRATIONS[0].up(db);
    await db.closeAsync();
    await expectSeedIntact(files);
    expect(await version(files)).toBe(1);
  });

  test('upgrades from an intermediate version without losing data', async () => {
    const files = createSqliteFiles();
    await seed(files);
    await expectSeedIntact(files, [...SQLITE_MIGRATIONS, v2]);
    expect(await version(files)).toBe(2);
    expect(await tables(files)).toContain('v2_marker');
  });

  test('a failing migration rolls back completely', async () => {
    const files = createSqliteFiles();
    await seed(files);
    const broken: SqliteMigration = {
      version: 2,
      async up(txn) {
        await txn.execAsync('CREATE TABLE half_done (id INTEGER);');
        throw new Error('boom');
      },
    };
    await expect(
      openSqliteStorage(() => files.open(), [...SQLITE_MIGRATIONS, broken]),
    ).rejects.toBeInstanceOf(StorageError);
    expect(await version(files)).toBe(1);
    expect(await tables(files)).not.toContain('half_done');
    await expectSeedIntact(files);
  });

  test('a newer schema version fails safely and keeps the data', async () => {
    const files = createSqliteFiles();
    await seed(files, [...SQLITE_MIGRATIONS, v2]);
    await expect(openSqliteStorage(() => files.open())).rejects.toMatchObject({
      kind: 'unsupportedVersion',
    });
    await expectSeedIntact(files, [...SQLITE_MIGRATIONS, v2]);
  });

  test('a malformed version fails as corrupt and keeps the data', async () => {
    const files = createSqliteFiles();
    await seed(files);
    await rawExec(files, "UPDATE schema_version SET version = 'x'");
    await expect(openSqliteStorage(() => files.open())).rejects.toMatchObject({
      kind: 'corrupt',
    });
    await rawExec(files, 'UPDATE schema_version SET version = 1');
    await expectSeedIntact(files);
  });
});

describe('SQLite failures', () => {
  test('an unreadable database file is reported as corrupt', async () => {
    const files = createSqliteFiles();
    files.files.set(
      'test.db',
      new TextEncoder().encode('not a sqlite file at all'.repeat(40)),
    );
    await expect(openSqliteStorage(() => files.open())).rejects.toMatchObject({
      kind: 'corrupt',
    });
    expect(files.files.get('test.db')).toBeDefined();
  });

  test('a database that cannot be opened is reported as unavailable', async () => {
    await expect(
      openSqliteStorage(() =>
        Promise.reject(new Error('unable to open database file')),
      ),
    ).rejects.toMatchObject({ kind: 'unavailable' });
  });

  test('a full disk is reported as quota and earlier records survive', async () => {
    const files = createSqliteFiles();
    await seed(files);
    let full = false;
    const storage = await openSqliteStorage(async (): Promise<SqliteDriver> => {
      const db = await files.open();
      return {
        ...db,
        async runAsync(source, params) {
          if (full)
            throw new Error('database or disk is full (code 13 SQLITE_FULL)');
          return db.runAsync(source, params);
        },
      };
    });
    full = true;
    const error = await storage
      .putRecord(record('2026-11-29', 'dhuhr'))
      .catch((e: unknown) => e);
    expect(error).toMatchObject({ kind: 'quota' });
    // The error never carries the record itself.
    expect(String((error as Error).message)).not.toMatch(/2026|dhuhr/);
    await expect(
      storage.listRecords(d('2026-11-01'), d('2026-11-30')),
    ).resolves.toEqual([record('2026-11-28', 'fajr')]);
    await storage.close();
  });

  test('unreadable settings fall back to defaults without being overwritten', async () => {
    const files = createSqliteFiles();
    await seed(files);
    await rawExec(
      files,
      "UPDATE preferences SET value = '{broken' WHERE key = 'settings'",
    );
    const storage = await openSqliteStorage(() => files.open());
    await expect(storage.readSettings()).rejects.toMatchObject({
      kind: 'corrupt',
    });
    await expect(createSettingsRepository(storage).get()).resolves.toEqual(
      DEFAULT_SETTINGS,
    );
    await storage.close();
    const [row] = await rawQuery<{ value: string }>(
      files,
      "SELECT value FROM preferences WHERE key = 'settings'",
    );
    expect(row.value).toBe('{broken');
  });

  test('malformed record rows are skipped, not deleted', async () => {
    const files = createSqliteFiles();
    await seed(files);
    await rawExec(
      files,
      "INSERT INTO prayer_records VALUES ('2026-11-28', 'isha', 'yesterday')",
    );
    const storage = await openSqliteStorage(() => files.open());
    await expect(
      storage.listRecords(d('2026-11-28'), d('2026-11-28')),
    ).resolves.toEqual([record('2026-11-28', 'fajr')]);
    await storage.close();
    expect(await rawQuery(files, 'SELECT * FROM prayer_records')).toHaveLength(
      2,
    );
  });

  test('maps SQLite error codes to storage error kinds', () => {
    expect(mapSqliteError(new Error('SQLITE_FULL'), 'unavailable').kind).toBe(
      'quota',
    );
    expect(
      mapSqliteError(
        new Error('database disk image is malformed'),
        'unavailable',
      ).kind,
    ).toBe('corrupt');
    expect(mapSqliteError(new Error('SQLITE_NOTADB'), 'unavailable').kind).toBe(
      'corrupt',
    );
    expect(mapSqliteError(new Error('SQLITE_CANTOPEN'), 'corrupt').kind).toBe(
      'unavailable',
    );
    expect(mapSqliteError(new Error('other'), 'corrupt').kind).toBe('corrupt');
    const original = new StorageError('quota');
    expect(mapSqliteError(original, 'unavailable')).toBe(original);
  });
});
