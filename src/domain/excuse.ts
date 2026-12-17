import {
  addDays,
  compareLocalDates,
  parseLocalDate,
  type LocalDate,
} from './local-date';

/**
 * Excuse mode (NK-111): days on which the user cannot pray (for example
 * hayız or lohusalık). The reason is never asked or stored. Excused days do
 * not break or extend the streak, are left out of every share and count,
 * and get no reminders.
 *
 * `to` is the last excused day (inclusive); null while the mode stays on
 * until the user turns it off.
 */
export type ExcusePeriod = {
  readonly from: LocalDate;
  readonly to: LocalDate | null;
};

/** Older periods beyond this are dropped, so settings stay small. */
export const MAX_EXCUSE_PERIODS = 120;

function covers(p: ExcusePeriod, date: LocalDate): boolean {
  return (
    compareLocalDates(p.from, date) <= 0 &&
    (p.to === null || compareLocalDates(date, p.to) <= 0)
  );
}

export function isExcused(
  periods: readonly ExcusePeriod[],
  date: LocalDate,
): boolean {
  return periods.some((p) => covers(p, date));
}

/** The period covering today, if the mode is on today. */
export function activeExcuse(
  periods: readonly ExcusePeriod[],
  today: LocalDate,
): ExcusePeriod | null {
  return periods.find((p) => covers(p, today)) ?? null;
}

/**
 * Turns the mode on from today: until turned off (`days` null) or for a
 * number of days including today.
 */
export function startExcuse(
  periods: readonly ExcusePeriod[],
  today: LocalDate,
  days: number | null,
): ExcusePeriod[] {
  const rest = endExcuse(periods, today);
  const to = days === null ? null : addDays(today, Math.max(1, days) - 1);
  return [...rest, { from: today, to }].slice(-MAX_EXCUSE_PERIODS);
}

/**
 * Turns the mode off. Today is no longer excused either (owner, 2026-12-17:
 * off means the day shows and counts as a normal day again, with its
 * reminders); a period that started today is removed.
 */
export function endExcuse(
  periods: readonly ExcusePeriod[],
  today: LocalDate,
): ExcusePeriod[] {
  return periods.flatMap((p) => (covers(p, today) ? cutBefore(p, today) : [p]));
}

/** The part of a period before `day`; nothing if it starts on `day`. */
function cutBefore(p: ExcusePeriod, day: LocalDate): ExcusePeriod[] {
  const to = addDays(day, -1);
  return compareLocalDates(to, p.from) < 0 ? [] : [{ from: p.from, to }];
}

/**
 * Settings value → valid periods; anything malformed is dropped. 3.11.2
 * stored a turned-off period up to and including the day it was turned off,
 * marked `stopped`; that day is not excused any more, so it is cut off.
 */
export function decodeExcusePeriods(value: unknown): ExcusePeriod[] {
  if (!Array.isArray(value)) return [];
  return value
    .flatMap((item): ExcusePeriod[] => {
      if (typeof item !== 'object' || item === null) return [];
      const raw = item as Record<string, unknown>;
      const from = parseLocalDate(raw.from);
      const to = raw.to === null ? null : parseLocalDate(raw.to);
      if (!from || (raw.to !== null && !to)) return [];
      if (to && compareLocalDates(to, from) < 0) return [];
      if (raw.stopped === true && to) return cutBefore({ from, to }, to);
      return [{ from, to }];
    })
    .slice(-MAX_EXCUSE_PERIODS);
}
