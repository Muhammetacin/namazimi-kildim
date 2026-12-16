import { addDays, localDateOf, type LocalDate } from './local-date';
import { PRAYERS, type PrayerId } from './prayer';
import type { DayPrayerTimes } from './prayer-times';

/** Shared with the iOS and Android widgets (NK-093); bump on a change. */
export const WIDGET_SNAPSHOT_VERSION = 1;

export type WidgetSnapshot = {
  readonly v: number;
  readonly rtl: boolean;
  /** Texts the widget shows, already in the app language. */
  readonly labels: {
    readonly app: string;
    readonly next: string;
    readonly today: string;
    readonly open: string;
  };
  /** Prayer starts of today and tomorrow, sorted; times pre-formatted. */
  readonly prayers: readonly {
    readonly id: PrayerId;
    readonly name: string;
    /** Epoch milliseconds. */
    readonly at: number;
    readonly time: string;
  }[];
  /** Local days (epoch ms bounds) with the number of recorded prayers. */
  readonly days: readonly {
    readonly start: number;
    readonly end: number;
    readonly recorded: number;
  }[];
};

/**
 * First instant of a local date in a time zone (DST-safe): the local day
 * starts between UTC-14 h and UTC+14 h of that date's UTC midnight.
 */
export function startOfLocalDate(date: LocalDate, timeZone: string): number {
  const [y, m, d] = date.split('-').map(Number);
  const step = 15 * 60000;
  let low = Date.UTC(y, m - 1, d) - 15 * 3600000;
  // Coarse walk to the first quarter hour of the date, then refine.
  while (localDateOf(new Date(low), timeZone) < date) low += step;
  let high = low;
  low -= step;
  while (high - low > 60000) {
    const mid = low + Math.floor((high - low) / 2 / 60000) * 60000;
    if (localDateOf(new Date(mid), timeZone) < date) low = mid;
    else high = mid;
  }
  return high;
}

/**
 * What the widgets need to show the next prayer, its countdown and today's
 * n/5 without the app running (NK-092). Two days, so the widget still knows
 * the next Sabah after Yatsı. No personal data beyond today's count.
 */
export function buildWidgetSnapshot(input: {
  today: LocalDate;
  timeZone: string;
  day: (date: LocalDate) => DayPrayerTimes;
  recordedToday: number;
  rtl: boolean;
  labels: WidgetSnapshot['labels'];
  prayerName: (prayer: PrayerId) => string;
  formatTime: (instant: Date) => string;
}): WidgetSnapshot {
  const dates = [input.today, addDays(input.today, 1)];
  const prayers = dates
    .flatMap((date) => {
      const times = input.day(date);
      return PRAYERS.flatMap((prayer) => {
        const at = times[prayer];
        return at
          ? [
              {
                id: prayer,
                name: input.prayerName(prayer),
                at: at.getTime(),
                time: input.formatTime(at),
              },
            ]
          : [];
      });
    })
    .sort((a, b) => a.at - b.at);
  const starts = [...dates, addDays(input.today, 2)].map((date) =>
    startOfLocalDate(date, input.timeZone),
  );
  return {
    v: WIDGET_SNAPSHOT_VERSION,
    rtl: input.rtl,
    labels: input.labels,
    prayers,
    days: [
      { start: starts[0], end: starts[1], recorded: input.recordedToday },
      { start: starts[1], end: starts[2], recorded: 0 },
    ],
  };
}
