import type { DayPrayerTimes } from './prayer-times';

/**
 * Kerahat (makruh) times, owner decision 2026-12-01 (NK-077): each lasts a
 * fixed 45 minutes.
 * - sunrise: from sunrise for 45 minutes (until the sun is a spear's length
 *   high);
 * - zeval: the 45 minutes before Dhuhr (the sun at its highest point);
 * - sunset: the 45 minutes before Maghrib (the sun turning yellow), until
 *   it has set.
 */
export const KERAHAT_MINUTES = 45;

export const KERAHAT_KINDS = ['sunrise', 'zeval', 'sunset'] as const;
export type KerahatKind = (typeof KERAHAT_KINDS)[number];

export type KerahatWindow = {
  readonly kind: KerahatKind;
  /** Inclusive. */
  readonly start: Date;
  /** Exclusive. */
  readonly end: Date;
};

const MINUTE = 60_000;

/**
 * The kerahat windows of one day, in time order. A window is left out when
 * the time it hangs on does not exist (polar day or night: no sunrise or
 * sunset), so nothing is shown that cannot be known.
 */
export function kerahatWindows(day: DayPrayerTimes): KerahatWindow[] {
  const span = KERAHAT_MINUTES * MINUTE;
  const windows: KerahatWindow[] = [];
  if (day.sunrise)
    windows.push({
      kind: 'sunrise',
      start: day.sunrise,
      end: new Date(day.sunrise.getTime() + span),
    });
  if (day.dhuhr)
    windows.push({
      kind: 'zeval',
      start: new Date(day.dhuhr.getTime() - span),
      end: day.dhuhr,
    });
  if (day.maghrib)
    windows.push({
      kind: 'sunset',
      start: new Date(day.maghrib.getTime() - span),
      end: day.maghrib,
    });
  return windows.sort((a, b) => a.start.getTime() - b.start.getTime());
}

/** The kerahat window `now` falls in, if any (start inclusive, end exclusive). */
export function activeKerahat(
  now: Date,
  days: readonly DayPrayerTimes[],
): KerahatWindow | null {
  const t = now.getTime();
  for (const day of days)
    for (const window of kerahatWindows(day))
      if (window.start.getTime() <= t && t < window.end.getTime())
        return window;
  return null;
}
