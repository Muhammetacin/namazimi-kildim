import {
  compareLocalDates,
  localDateOf,
  parseLocalDate,
  type LocalDate,
} from '../domain/local-date';
import { isPrayerId, type PrayerId } from '../domain/prayer';
import type { PrayerRecordRepository } from './prayer-record-repository';
import type { PutRecordResult } from './storage';

export type PrayerTrackingErrorReason =
  'invalidDate' | 'invalidPrayer' | 'futureDate';

export class PrayerTrackingError extends Error {
  readonly reason: PrayerTrackingErrorReason;

  constructor(reason: PrayerTrackingErrorReason) {
    super(`Prayer record rejected: ${reason}`);
    this.name = 'PrayerTrackingError';
    this.reason = reason;
  }
}

export type PrayerTrackingDeps = {
  records: PrayerRecordRepository;
  /** Current instant; injected for tests. */
  now: () => Date;
  /** IANA time zone from the settings; defines the local date. */
  timeZone: () => string;
};

export type PrayerTracking = {
  today(): LocalDate;
  /** "Kıldım": idempotent, a second tap keeps the first record. */
  markPrayed(date: string, prayer: string): Promise<PutRecordResult>;
  /** "Geri al": removes the record; the prayer becomes unrecorded again. */
  undo(date: string, prayer: string): Promise<boolean>;
};

function validate(
  date: string,
  prayer: string,
): { date: LocalDate; prayer: PrayerId } {
  const parsed = parseLocalDate(date);
  if (!parsed) throw new PrayerTrackingError('invalidDate');
  if (!isPrayerId(prayer)) throw new PrayerTrackingError('invalidPrayer');
  return { date: parsed, prayer };
}

export function createPrayerTracking(deps: PrayerTrackingDeps): PrayerTracking {
  const today = () => localDateOf(deps.now(), deps.timeZone());

  return {
    today,
    async markPrayed(date, prayer) {
      const input = validate(date, prayer);
      if (compareLocalDates(input.date, today()) > 0) {
        throw new PrayerTrackingError('futureDate');
      }
      return deps.records.save({
        ...input,
        recordedAt: deps.now().toISOString(),
      });
    },
    async undo(date, prayer) {
      const input = validate(date, prayer);
      return deps.records.remove(input.date, input.prayer);
    },
  };
}
