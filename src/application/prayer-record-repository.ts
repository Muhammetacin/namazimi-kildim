import {
  addDays,
  compareLocalDates,
  daysInMonth,
  formatLocalDate,
  startOfWeek,
  type LocalDate,
} from '../domain/local-date';
import type { PrayerId } from '../domain/prayer';
import type { PrayerRecord } from '../domain/prayer-record';
import type { PutRecordResult, Storage } from './storage';

export type PrayerRecordRepository = {
  /** Inclusive range in one storage query. */
  range(from: LocalDate, to: LocalDate): Promise<PrayerRecord[]>;
  /** Monday to Sunday of the week containing `date`. */
  week(date: LocalDate): Promise<PrayerRecord[]>;
  /** `month` is 1-based. */
  month(year: number, month: number): Promise<PrayerRecord[]>;
  year(year: number): Promise<PrayerRecord[]>;
  save(record: PrayerRecord): Promise<PutRecordResult>;
  remove(date: LocalDate, prayer: PrayerId): Promise<boolean>;
  /** Oldest recorded date, or null when nothing is recorded yet. */
  earliest(): Promise<LocalDate | null>;
};

function assertMonth(month: number) {
  if (!Number.isInteger(month) || month < 1 || month > 12) {
    throw new RangeError('Invalid month');
  }
}

export function createPrayerRecordRepository(
  storage: Storage,
): PrayerRecordRepository {
  async function range(from: LocalDate, to: LocalDate) {
    if (compareLocalDates(from, to) > 0) {
      throw new RangeError('Range start is after its end');
    }
    return storage.listRecords(from, to);
  }

  return {
    range,
    async week(date) {
      const monday = startOfWeek(date);
      return range(monday, addDays(monday, 6));
    },
    async month(year, month) {
      assertMonth(month);
      return range(
        formatLocalDate(year, month, 1),
        formatLocalDate(year, month, daysInMonth(year, month)),
      );
    },
    async year(year) {
      return range(formatLocalDate(year, 1, 1), formatLocalDate(year, 12, 31));
    },
    save: (record) => storage.putRecord(record),
    remove: (date, prayer) => storage.deleteRecord(date, prayer),
    earliest: () => storage.earliestRecordDate(),
  };
}
