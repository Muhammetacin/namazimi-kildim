import { addDays, compareLocalDates, type LocalDate } from './local-date';
import type { PrayerId } from './prayer';
import {
  TIME_EVENTS,
  isPrayerEvent,
  type DayPrayerTimes,
  type TimeEvent,
} from './prayer-times';
import type { NotificationSettings } from './settings';

/**
 * Local reminders (NK-053–NK-056). Pure planning: which notifications to
 * hold for the next days. The platform layer replaces all pending local
 * notifications with this list whenever something changes.
 */
export type PlannedNotification = {
  /** Stable id: `${date}|${prayer}|${kind}`. */
  readonly id: string;
  readonly kind: 'start' | 'end';
  readonly prayer: PrayerId;
  /** Local date the prayer belongs to (Isha after midnight: that evening). */
  readonly date: LocalDate;
  /** When the notification fires. */
  readonly at: Date;
  /** Minutes before the start (start) or before the end (end). */
  readonly minutesBefore: number;
};

/** Days planned ahead. 3 days × 5 prayers × 2 = 30, well below iOS's 64. */
export const PLAN_DAYS = 3;
/** iOS keeps at most 64 pending local notifications; stay below it. */
export const MAX_PENDING = 60;
/** The end reminder fires this long before the period ends (NK-055). */
export const END_REMINDER_MINUTES = 15;

const MINUTE = 60_000;

export type PlanInput = {
  readonly now: Date;
  readonly today: LocalDate;
  readonly settings: NotificationSettings;
  /** Prayer times of a local date (null where a time does not exist). */
  readonly day: (date: LocalDate) => DayPrayerTimes;
  /** Prayers already recorded on a date: they get no end reminder. */
  readonly recorded: (date: LocalDate) => ReadonlySet<PrayerId>;
  /** Excuse mode (NK-111): no reminders on these days. */
  readonly excused?: (date: LocalDate) => boolean;
  readonly days?: number;
};

type Event = { event: TimeEvent; date: LocalDate; at: Date };

/**
 * - Start reminder `leadMinutes` before each selected prayer (0 = when the
 *   time begins).
 * - Optional end reminder 15 minutes before the period ends; the period ends
 *   at the next event (Sabah at sunrise, Yatsı at the next Sabah). None for
 *   a recorded prayer.
 * - Only future instants; nothing when reminders are off.
 * The window starts yesterday, so last night's Yatsı end reminder (before
 * today's Sabah) is kept.
 */
export function planNotifications(input: PlanInput): PlannedNotification[] {
  const { settings, now } = input;
  if (!settings.enabled) return [];
  const count = input.days ?? PLAN_DAYS;
  const first = addDays(input.today, -1);
  // One extra day so the last Yatsı has its end (the next Sabah).
  const timeline: Event[] = [];
  for (let i = 0; i <= count + 1; i++) {
    const day = input.day(addDays(first, i));
    for (const event of TIME_EVENTS) {
      const at = day[event];
      if (at) timeline.push({ event, date: day.date, at });
    }
  }
  timeline.sort((a, b) => a.at.getTime() - b.at.getTime());

  const last = addDays(input.today, count - 1);
  const plan: PlannedNotification[] = [];
  timeline.forEach((item, index) => {
    if (!isPrayerEvent(item.event)) return;
    if (input.excused?.(item.date)) return;
    const prayer = item.event;
    if (!settings.prayers[prayer]) return;
    if (compareLocalDates(item.date, last) > 0) return;

    const start = new Date(item.at.getTime() - settings.leadMinutes * MINUTE);
    if (start > now && compareLocalDates(item.date, input.today) >= 0) {
      plan.push({
        id: `${item.date}|${prayer}|start`,
        kind: 'start',
        prayer,
        date: item.date,
        at: start,
        minutesBefore: settings.leadMinutes,
      });
    }

    const end = timeline[index + 1];
    if (!settings.endReminder || !end) return;
    const at = new Date(end.at.getTime() - END_REMINDER_MINUTES * MINUTE);
    // A period shorter than the reminder gets none; a recorded prayer neither.
    if (at <= item.at || at <= now) return;
    if (input.recorded(item.date).has(prayer)) return;
    plan.push({
      id: `${item.date}|${prayer}|end`,
      kind: 'end',
      prayer,
      date: item.date,
      at,
      minutesBefore: END_REMINDER_MINUTES,
    });
  });

  return plan
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .slice(0, MAX_PENDING);
}
