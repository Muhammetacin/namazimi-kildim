import {
  compareLocalDates,
  parseLocalDate,
  type LocalDate,
} from './local-date';
import { comparePrayers, isPrayerId, type PrayerId } from './prayer';

/**
 * Proof that the user marked a prayer as performed. The absence of a record
 * only means "not recorded"; it is never treated as a missed prayer.
 */
export type PrayerRecord = {
  readonly date: LocalDate;
  readonly prayer: PrayerId;
  /** ISO 8601 UTC instant at which the record was made. */
  readonly recordedAt: string;
};

const ISO_INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/;

export function isIsoInstant(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    ISO_INSTANT.test(value) &&
    !Number.isNaN(Date.parse(value))
  );
}

/** Validates an untrusted stored value; returns null if it is malformed. */
export function decodePrayerRecord(value: unknown): PrayerRecord | null {
  if (typeof value !== 'object' || value === null) return null;
  const { date, prayer, recordedAt } = value as Record<string, unknown>;
  const parsedDate = parseLocalDate(date);
  if (!parsedDate || !isPrayerId(prayer) || !isIsoInstant(recordedAt)) {
    return null;
  }
  return { date: parsedDate, prayer, recordedAt };
}

export function compareRecords(a: PrayerRecord, b: PrayerRecord): number {
  return (
    compareLocalDates(a.date, b.date) || comparePrayers(a.prayer, b.prayer)
  );
}
