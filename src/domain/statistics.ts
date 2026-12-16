import { addDays, compareLocalDates, type LocalDate } from './local-date';
import { PRAYERS, type PrayerId } from './prayer';
import type { PrayerRecord } from './prayer-record';

/** Whether a day is excused (NK-111); none by default. */
export type Excused = (date: LocalDate) => boolean;
const NONE: Excused = () => false;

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
  /** Excused days (NK-111) are left out entirely. */
  excused: Excused = NONE,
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
    if (excused(date)) continue;
    const count = Math.min(counts.get(date) ?? 0, PRAYERS.length);
    prayed += count;
    if (count === PRAYERS.length) completeDays += 1;
    elapsedDays += 1;
  }
  return { prayed, completeDays, elapsedDays };
}

/** Recorded prayers per local date, as sets (per-prayer statistics). */
export function prayersByDate(
  records: readonly PrayerRecord[],
): Map<LocalDate, Set<PrayerId>> {
  const result = new Map<LocalDate, Set<PrayerId>>();
  for (const record of records) {
    const set = result.get(record.date) ?? new Set<PrayerId>();
    set.add(record.prayer);
    result.set(record.date, set);
  }
  return result;
}

/**
 * Share (0–1) of the elapsed days of a period on which each prayer was
 * recorded (NK-097). Null when no day of the period has passed yet.
 */
export function prayerRates(
  prayers: ReadonlyMap<LocalDate, ReadonlySet<PrayerId>>,
  from: LocalDate,
  to: LocalDate,
  today: LocalDate,
  excused: Excused = NONE,
): Record<PrayerId, number> | null {
  const last = compareLocalDates(to, today) < 0 ? to : today;
  const totals = Object.fromEntries(PRAYERS.map((p) => [p, 0])) as Record<
    PrayerId,
    number
  >;
  let days = 0;
  for (
    let date = from;
    compareLocalDates(date, last) <= 0;
    date = addDays(date, 1)
  ) {
    if (excused(date)) continue;
    days += 1;
    for (const prayer of prayers.get(date) ?? []) totals[prayer] += 1;
  }
  if (days === 0) return null;
  return Object.fromEntries(
    PRAYERS.map((p) => [p, totals[p] / days]),
  ) as Record<PrayerId, number>;
}

/** Share (0–1) of all possible prayers of the elapsed days that were recorded. */
export function periodRate(stats: PeriodStats): number | null {
  return stats.elapsedDays === 0
    ? null
    : stats.prayed / (stats.elapsedDays * PRAYERS.length);
}

const complete = (counts: ReadonlyMap<LocalDate, number>, date: LocalDate) =>
  (counts.get(date) ?? 0) >= PRAYERS.length;

/**
 * Days with all five prayers in a row up to today (NK-097). Today counts
 * once it is complete; an unfinished today does not break the streak.
 */
export function currentStreak(
  counts: ReadonlyMap<LocalDate, number>,
  today: LocalDate,
  limit = 400,
  /** Excused days neither break nor extend the streak (NK-111). */
  excused: Excused = NONE,
): number {
  let date =
    complete(counts, today) || excused(today) ? today : addDays(today, -1);
  let streak = 0;
  for (let step = 0; step < limit; step++) {
    if (excused(date)) {
      date = addDays(date, -1);
      continue;
    }
    if (!complete(counts, date)) break;
    streak += 1;
    date = addDays(date, -1);
  }
  return streak;
}

/** Longest run of complete days inside a period, up to today (NK-097). */
export function longestStreak(
  counts: ReadonlyMap<LocalDate, number>,
  from: LocalDate,
  to: LocalDate,
  today: LocalDate,
  excused: Excused = NONE,
): number {
  const last = compareLocalDates(to, today) < 0 ? to : today;
  let best = 0;
  let run = 0;
  for (
    let date = from;
    compareLocalDates(date, last) <= 0;
    date = addDays(date, 1)
  ) {
    if (excused(date)) continue;
    run = complete(counts, date) ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}
