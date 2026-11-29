import { addDays, compareLocalDates, type LocalDate } from './local-date';
import { PRAYERS } from './prayer';
import type { PrayerRecord } from './prayer-record';

/** Recorded prayers per local date (0–5). Days without records are absent. */
export function countByDate(
  records: readonly PrayerRecord[],
): Map<LocalDate, number> {
  const prayers = new Map<LocalDate, Set<string>>();
  for (const record of records) {
    const set = prayers.get(record.date) ?? new Set<string>();
    set.add(record.prayer);
    prayers.set(record.date, set);
  }
  return new Map([...prayers].map(([date, set]) => [date, set.size]));
}

export type PeriodStats = {
  /** "kılınan namaz": recorded prayers in the period. */
  readonly prayed: number;
  /** "beş vakit tamamlanan gün": days with all five prayers recorded. */
  readonly completeDays: number;
  /** Days from the start of the period up to today (future days excluded). */
  readonly elapsedDays: number;
};

/**
 * Statistics of an inclusive period. Days after `today` are not counted.
 * There is deliberately no "missed" figure: an unrecorded prayer is not proof
 * of a missed prayer (AGENTS.md).
 */
export function periodStats(
  counts: ReadonlyMap<LocalDate, number>,
  from: LocalDate,
  to: LocalDate,
  today: LocalDate,
): PeriodStats {
  const last = compareLocalDates(to, today) < 0 ? to : today;
  let prayed = 0;
  let completeDays = 0;
  let elapsedDays = 0;
  for (
    let date = from;
    compareLocalDates(date, last) <= 0;
    date = addDays(date, 1)
  ) {
    const count = Math.min(counts.get(date) ?? 0, PRAYERS.length);
    prayed += count;
    if (count === PRAYERS.length) completeDays += 1;
    elapsedDays += 1;
  }
  return { prayed, completeDays, elapsedDays };
}
