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

export function isExcused(
  periods: readonly ExcusePeriod[],
  date: LocalDate,
): boolean {
  return periods.some(
    (p) =>
      compareLocalDates(p.from, date) <= 0 &&
      (p.to === null || compareLocalDates(date, p.to) <= 0),
  );
}

/** The period covering today, if the mode is on today. */
export function activeExcuse(
  periods: readonly ExcusePeriod[],
  today: LocalDate,
): ExcusePeriod | null {
  return (
    periods.find(
      (p) =>
        compareLocalDates(p.from, today) <= 0 &&
        (p.to === null || compareLocalDates(today, p.to) <= 0),
    ) ?? null
  );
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
  const rest = endExcuse(periods, today, false);
  const to = days === null ? null : addDays(today, Math.max(1, days) - 1);
  return [...rest, { from: today, to }].slice(-MAX_EXCUSE_PERIODS);
}

/**
 * Turns the mode off. Today stays excused (`keepToday`), so the prayers
 * already passed today do not count against the user; reminders come back
 * from tomorrow.
 */
export function endExcuse(
  periods: readonly ExcusePeriod[],
  today: LocalDate,
  keepToday = true,
): ExcusePeriod[] {
  const yesterday = addDays(today, -1);
  return periods.flatMap((p) => {
    if (activeExcuse([p], today) === null) return [p];
    const to = keepToday ? today : yesterday;
    return compareLocalDates(to, p.from) < 0 ? [] : [{ from: p.from, to }];
  });
}

/** Settings value → valid periods; anything malformed is dropped. */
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
      return [{ from, to }];
    })
    .slice(-MAX_EXCUSE_PERIODS);
}
