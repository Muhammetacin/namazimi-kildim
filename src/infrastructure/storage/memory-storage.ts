import {
  StorageError,
  type Storage,
  type StorageErrorKind,
} from '../../application/storage';
import { compareLocalDates, type LocalDate } from '../../domain/local-date';
import {
  compareRecords,
  decodePrayerRecord,
  type PrayerRecord,
} from '../../domain/prayer-record';
import { ABDEST_KEY, ONBOARDING_KEY, SETTINGS_KEY } from './schema';

/** Shared state so a reopened memory storage sees earlier writes. */
export type MemoryBackend = {
  records: Map<string, unknown>;
  preferences: Map<string, unknown>;
  /** Test hook: makes every write fail with this kind. */
  failWrites: StorageErrorKind | null;
};

export function createMemoryBackend(): MemoryBackend {
  return { records: new Map(), preferences: new Map(), failWrites: null };
}

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const keyOf = (record: Pick<PrayerRecord, 'date' | 'prayer'>) =>
  `${record.date}|${record.prayer}`;

export function createMemoryStorage(
  backend: MemoryBackend = createMemoryBackend(),
): Storage {
  let closed = false;

  function check(write: boolean) {
    if (closed) throw new StorageError('unavailable');
    if (write && backend.failWrites) throw new StorageError(backend.failWrites);
  }

  return {
    async listRecords(from, to) {
      check(false);
      return [...backend.records.values()]
        .map(decodePrayerRecord)
        .filter((record): record is PrayerRecord => record !== null)
        .filter(
          (record) =>
            compareLocalDates(record.date, from) >= 0 &&
            compareLocalDates(record.date, to) <= 0,
        )
        .sort(compareRecords);
    },
    async putRecord(record) {
      check(true);
      if (!decodePrayerRecord(record)) throw new RangeError('Invalid record');
      const key = keyOf(record);
      if (backend.records.has(key)) return 'exists';
      backend.records.set(key, clone(record));
      return 'created';
    },
    async deleteRecord(date, prayer) {
      check(true);
      return backend.records.delete(keyOf({ date, prayer }));
    },
    async earliestRecordDate() {
      check(false);
      let earliest: LocalDate | null = null;
      for (const value of backend.records.values()) {
        const record = decodePrayerRecord(value);
        if (
          record &&
          (earliest === null || compareLocalDates(record.date, earliest) < 0)
        ) {
          earliest = record.date;
        }
      }
      return earliest;
    },
    async readSettings() {
      check(false);
      const value = backend.preferences.get(SETTINGS_KEY);
      return value === undefined ? null : clone(value);
    },
    async writeSettings(settings) {
      check(true);
      backend.preferences.set(SETTINGS_KEY, clone(settings));
    },
    async readOnboarding() {
      check(false);
      const value = backend.preferences.get(ONBOARDING_KEY);
      return value === undefined ? null : clone(value);
    },
    async writeOnboarding(state) {
      check(true);
      backend.preferences.set(ONBOARDING_KEY, clone(state));
    },
    async readAbdest() {
      check(false);
      const value = backend.preferences.get(ABDEST_KEY);
      return value === undefined ? null : clone(value);
    },
    async writeAbdest(counts) {
      check(true);
      backend.preferences.set(ABDEST_KEY, clone(counts));
    },
    async clearAll() {
      check(true);
      backend.records.clear();
      backend.preferences.clear();
    },
    async persistence() {
      return 'best-effort';
    },
    async close() {
      closed = true;
    },
  };
}
