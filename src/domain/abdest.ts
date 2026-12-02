import { compareLocalDates, isLocalDate, type LocalDate } from './local-date';

/**
 * How many times abdest was taken per day (owner decision 2026-12-01,
 * NK-082): one number per day, not separate records like prayers. Days
 * without abdest are left out.
 */
/** Keys are local dates (YYYY-MM-DD). */
export type AbdestCounts = Readonly<Record<string, number>>;

/** Highest count kept for one day (guards against a broken file). */
export const MAX_ABDEST_PER_DAY = 99;

/** Valid entries of stored or imported data; anything else is dropped. */
export function decodeAbdestCounts(value: unknown): AbdestCounts {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const counts: Record<string, number> = {};
  for (const [date, count] of Object.entries(value))
    if (
      isLocalDate(date) &&
      Number.isInteger(count) &&
      (count as number) > 0 &&
      (count as number) <= MAX_ABDEST_PER_DAY
    )
      counts[date] = count as number;
  return counts;
}

/** `counts` with `delta` added to `date`, never below 0 (0 removes the day). */
export function addAbdest(
  counts: AbdestCounts,
  date: LocalDate,
  delta: number,
): AbdestCounts {
  const next = Math.min(
    MAX_ABDEST_PER_DAY,
    Math.max(0, (counts[date] ?? 0) + delta),
  );
  const result: Record<string, number> = { ...counts };
  if (next === 0) delete result[date];
  else result[date] = next;
  return result;
}

/** Total from `from` to `to`, both inclusive. */
export function sumAbdest(
  counts: AbdestCounts,
  from: LocalDate,
  to: LocalDate,
): number {
  let total = 0;
  for (const [date, count] of Object.entries(counts))
    if (
      compareLocalDates(date as LocalDate, from) >= 0 &&
      compareLocalDates(date as LocalDate, to) <= 0
    )
      total += count;
  return total;
}

/** The larger count per day: an import never lowers what is stored. */
export function mergeAbdest(
  stored: AbdestCounts,
  imported: AbdestCounts,
): AbdestCounts {
  const result: Record<string, number> = { ...stored };
  for (const [date, count] of Object.entries(imported))
    result[date] = Math.max(result[date] ?? 0, count);
  return result;
}
