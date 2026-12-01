import type { Storage } from '../../src/application/storage';
import { localDate } from '../../src/domain/local-date';
import type { PrayerId } from '../../src/domain/prayer';
import type { PrayerRecord } from '../../src/domain/prayer-record';
import { DEFAULT_SETTINGS, type Settings } from '../../src/domain/settings';

/** Opens the same underlying database each time: a reopen is a restart. */
export type StorageHarness = { open(): Promise<Storage> };

export const record = (
  date: string,
  prayer: PrayerId,
  recordedAt = `${date}T12:00:00.000Z`,
): PrayerRecord => ({ date: localDate(date), prayer, recordedAt });

const d = localDate;

export const customSettings: Settings = {
  ...DEFAULT_SETTINGS,
  location: {
    name: 'İstanbul, Türkiye — إسطنبول',
    latitude: 41.01,
    longitude: 28.97,
  },
  timeZone: 'Europe/Istanbul',
  method: 'muslimWorldLeague',
  asrSchool: 'hanafi',
  highLatitudeRule: 'seventhOfTheNight',
  notifications: {
    ...DEFAULT_SETTINGS.notifications,
    prayers: { ...DEFAULT_SETTINGS.notifications.prayers, isha: false },
    leadMinutes: 15,
    sound: 'silent',
    endReminder: true,
  },
  language: 'ar',
  timeFormat: '12h',
};

/**
 * A fixed sequence of operations whose observable results must be identical
 * on every adapter.
 */
export async function scenario(storage: Storage) {
  const out: unknown[] = [];
  out.push(await storage.listRecords(d('2026-01-01'), d('2026-12-31')));
  out.push(await storage.putRecord(record('2026-11-28', 'isha')));
  out.push(await storage.putRecord(record('2026-11-28', 'fajr')));
  out.push(await storage.putRecord(record('2026-11-27', 'maghrib')));
  out.push(
    await storage.putRecord(
      record('2026-11-28', 'fajr', '2026-11-28T20:00:00.000Z'),
    ),
  );
  out.push(await storage.putRecord(record('2025-12-31', 'isha')));
  out.push(await storage.putRecord(record('2027-01-01', 'fajr')));
  out.push(await storage.listRecords(d('2026-01-01'), d('2026-12-31')));
  out.push(await storage.deleteRecord(d('2026-11-28'), 'isha'));
  out.push(await storage.deleteRecord(d('2026-11-28'), 'isha'));
  out.push(await storage.listRecords(d('2026-11-28'), d('2026-11-28')));
  out.push(await storage.earliestRecordDate());
  out.push(await storage.readSettings());
  await storage.writeSettings(customSettings);
  out.push(await storage.readSettings());
  out.push(await storage.readOnboarding());
  await storage.writeOnboarding({ completed: true });
  out.push(await storage.readOnboarding());
  return out;
}

export function storageContract(
  name: string,
  createHarness: () => Promise<StorageHarness>,
) {
  describe(`${name} storage contract`, () => {
    let harness: StorageHarness;
    let storage: Storage;

    beforeEach(async () => {
      harness = await createHarness();
      storage = await harness.open();
    });

    afterEach(async () => {
      await storage.close().catch(() => undefined);
    });

    test('starts empty', async () => {
      await expect(
        storage.listRecords(d('1900-01-01'), d('9999-12-31')),
      ).resolves.toEqual([]);
      await expect(storage.readSettings()).resolves.toBeNull();
      await expect(storage.readOnboarding()).resolves.toBeNull();
    });

    test('putRecord is idempotent per local date and prayer', async () => {
      const first = record('2026-11-28', 'asr', '2026-11-28T13:10:00.000Z');
      await expect(storage.putRecord(first)).resolves.toBe('created');
      await expect(
        storage.putRecord({ ...first, recordedAt: '2026-11-28T14:00:00.000Z' }),
      ).resolves.toBe('exists');
      await expect(
        storage.listRecords(d('2026-11-28'), d('2026-11-28')),
      ).resolves.toEqual([first]);
    });

    test('concurrent duplicate taps create a single record', async () => {
      const results = await Promise.all([
        storage.putRecord(record('2026-11-28', 'dhuhr')),
        storage.putRecord(record('2026-11-28', 'dhuhr')),
      ]);
      expect(results.sort()).toEqual(['created', 'exists']);
      await expect(
        storage.listRecords(d('2026-11-28'), d('2026-11-28')),
      ).resolves.toHaveLength(1);
    });

    test('lists an inclusive range ordered by date and prayer order', async () => {
      for (const r of [
        record('2026-12-01', 'fajr'),
        record('2026-11-30', 'isha'),
        record('2026-11-30', 'fajr'),
        record('2026-11-30', 'asr'),
        record('2026-11-29', 'maghrib'),
        record('2026-11-23', 'dhuhr'),
      ]) {
        await storage.putRecord(r);
      }
      const list = await storage.listRecords(d('2026-11-23'), d('2026-11-30'));
      expect(list.map((r) => `${r.date} ${r.prayer}`)).toEqual([
        '2026-11-23 dhuhr',
        '2026-11-29 maghrib',
        '2026-11-30 fajr',
        '2026-11-30 asr',
        '2026-11-30 isha',
      ]);
    });

    test('deleteRecord removes only the given record', async () => {
      await storage.putRecord(record('2026-11-28', 'fajr'));
      await storage.putRecord(record('2026-11-28', 'dhuhr'));
      await expect(storage.deleteRecord(d('2026-11-28'), 'fajr')).resolves.toBe(
        true,
      );
      await expect(storage.deleteRecord(d('2026-11-28'), 'fajr')).resolves.toBe(
        false,
      );
      const list = await storage.listRecords(d('2026-11-28'), d('2026-11-28'));
      expect(list.map((r) => r.prayer)).toEqual(['dhuhr']);
    });

    test('rejects malformed records without storing them', async () => {
      const bad = { ...record('2026-11-28', 'fajr'), prayer: 'sunrise' };
      await expect(storage.putRecord(bad as PrayerRecord)).rejects.toThrow(
        RangeError,
      );
      await expect(
        storage.listRecords(d('2026-11-28'), d('2026-11-28')),
      ).resolves.toEqual([]);
    });

    test('stores and overwrites settings and onboarding', async () => {
      await storage.writeSettings(DEFAULT_SETTINGS);
      await storage.writeSettings(customSettings);
      await expect(storage.readSettings()).resolves.toEqual(customSettings);
      await storage.writeOnboarding({ completed: false });
      await storage.writeOnboarding({ completed: true });
      await expect(storage.readOnboarding()).resolves.toEqual({
        completed: true,
      });
    });

    test('returns the same data after reopening', async () => {
      await storage.putRecord(record('2026-11-28', 'fajr'));
      await storage.putRecord(record('2024-02-29', 'isha'));
      await storage.writeSettings(customSettings);
      await storage.writeOnboarding({ completed: true });
      const before = await storage.listRecords(
        d('2000-01-01'),
        d('2099-12-31'),
      );
      await storage.close();

      storage = await harness.open();
      await expect(
        storage.listRecords(d('2000-01-01'), d('2099-12-31')),
      ).resolves.toEqual(before);
      await expect(storage.readSettings()).resolves.toEqual(customSettings);
      await expect(storage.readOnboarding()).resolves.toEqual({
        completed: true,
      });
    });

    test('abdest counts: round trip, empty when never written, gone after clearAll', async () => {
      await expect(storage.readAbdest()).resolves.toBeNull();
      await storage.writeAbdest({ '2026-12-01': 3, '2024-02-29': 1 });
      await storage.close();
      storage = await harness.open();
      await expect(storage.readAbdest()).resolves.toEqual({
        '2026-12-01': 3,
        '2024-02-29': 1,
      });
      await storage.clearAll();
      await expect(storage.readAbdest()).resolves.toBeNull();
    });

    test('clearAll deletes records, settings and onboarding; storage stays usable', async () => {
      await storage.putRecord(record('2026-11-28', 'fajr'));
      await storage.putRecord(record('2024-02-29', 'isha'));
      await storage.writeSettings(customSettings);
      await storage.writeOnboarding({ completed: true });
      await storage.clearAll();
      await expect(
        storage.listRecords(d('2000-01-01'), d('2099-12-31')),
      ).resolves.toEqual([]);
      await expect(storage.earliestRecordDate()).resolves.toBeNull();
      await expect(storage.readSettings()).resolves.toBeNull();
      await expect(storage.readOnboarding()).resolves.toBeNull();
      await expect(
        storage.putRecord(record('2026-11-29', 'asr')),
      ).resolves.toBe('created');
      await storage.close();
      storage = await harness.open();
      await expect(
        storage.listRecords(d('2000-01-01'), d('2099-12-31')),
      ).resolves.toHaveLength(1);
      await expect(storage.readSettings()).resolves.toBeNull();
    });

    test('earliest record date', async () => {
      await expect(storage.earliestRecordDate()).resolves.toBeNull();
      await storage.putRecord(record('2026-11-28', 'isha'));
      await storage.putRecord(record('2024-02-29', 'fajr'));
      await storage.putRecord(record('2025-06-01', 'asr'));
      await expect(storage.earliestRecordDate()).resolves.toBe('2024-02-29');
      await storage.deleteRecord(d('2024-02-29'), 'fajr');
      await expect(storage.earliestRecordDate()).resolves.toBe('2025-06-01');
    });

    test('reports a persistence level', async () => {
      await expect(storage.persistence()).resolves.toMatch(
        /^(persistent|best-effort)$/,
      );
    });
  });
}
