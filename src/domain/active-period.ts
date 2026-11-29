import type { LocalDate } from './local-date';
import type { PrayerId } from './prayer';
import {
  TIME_EVENTS,
  isPrayerEvent,
  type DayPrayerTimes,
  type TimeEvent,
} from './prayer-times';

export type ScheduledEvent = {
  readonly event: TimeEvent;
  /** Local date the event belongs to (Isha after midnight: the evening before). */
  readonly date: LocalDate;
  readonly at: Date;
};

export type ActivePeriod =
  | {
      readonly kind: 'prayer';
      readonly prayer: PrayerId;
      readonly date: LocalDate;
      readonly start: Date;
      /** Start of the next event; null if unknown (polar day/night). */
      readonly end: Date | null;
      readonly next: ScheduledEvent | null;
      readonly remainingMs: number | null;
    }
  | {
      /** Between sunrise and Dhuhr, or no times known around `now`. */
      readonly kind: 'none';
      /** The event that started the gap (sunrise), if known. */
      readonly since: ScheduledEvent | null;
      readonly next: ScheduledEvent | null;
      readonly remainingMs: number | null;
    };

/**
 * Periods are half-open: a prayer is active from its start instant
 * (inclusive) until the next event (exclusive). Fajr ends at sunrise; Isha
 * lasts until the next day's Fajr (owner decision, matches the prototype).
 *
 * `days` must cover the day before and after the local date of `now`, so the
 * previous evening's Isha and the next morning's Fajr are known.
 */
export function activePeriod(
  now: Date,
  days: readonly DayPrayerTimes[],
): ActivePeriod {
  const timeline: ScheduledEvent[] = days
    .flatMap((day) =>
      TIME_EVENTS.map((event) => ({ event, date: day.date, at: day[event] })),
    )
    .filter((item): item is ScheduledEvent => item.at !== null)
    .sort((a, b) => a.at.getTime() - b.at.getTime());

  const t = now.getTime();
  let current: ScheduledEvent | null = null;
  let next: ScheduledEvent | null = null;
  for (const item of timeline) {
    if (item.at.getTime() <= t) current = item;
    else {
      next = item;
      break;
    }
  }
  const remainingMs = next ? next.at.getTime() - t : null;

  if (!current || !isPrayerEvent(current.event)) {
    return { kind: 'none', since: current, next, remainingMs };
  }
  return {
    kind: 'prayer',
    prayer: current.event,
    date: current.date,
    start: current.at,
    end: next?.at ?? null,
    next,
    remainingMs,
  };
}
