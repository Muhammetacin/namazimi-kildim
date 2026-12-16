import type { LocalDate } from '../domain/local-date';
import {
  planNotifications,
  type PlannedNotification,
} from '../domain/notification-plan';
import type { PrayerId } from '../domain/prayer';
import type { DayPrayerTimes } from '../domain/prayer-times';
import type {
  NotificationSettings,
  NotificationSound,
} from '../domain/settings';

/** System permission for notifications (NK-052). */
export type NotificationPermission =
  /** Allowed (iOS provisional counts as allowed). */
  | 'granted'
  /** Not asked yet. */
  | 'undetermined'
  /** Refused, the app may ask again. */
  | 'denied'
  /** Refused for good: only the system settings can change it. */
  | 'blocked'
  /** No local notifications on this platform (web, NK-057). */
  | 'unsupported';

/** Android 12+ "Alarms & reminders" access; `notNeeded` elsewhere. */
export type ExactAlarmState = 'granted' | 'denied' | 'notNeeded';

export type ScheduledReminder = {
  readonly id: string;
  readonly at: Date;
  readonly title: string;
  readonly body: string;
  readonly sound: NotificationSound;
};

export type NotificationPort = {
  permission(): Promise<NotificationPermission>;
  requestPermission(): Promise<NotificationPermission>;
  exactAlarm(): Promise<ExactAlarmState>;
  openExactAlarmSettings(): Promise<void>;
  openAppSettings(): Promise<void>;
  /** Replaces every pending local notification of the app with `items`. */
  replaceAll(items: readonly ScheduledReminder[]): Promise<void>;
};

export type ReminderText = (item: PlannedNotification) => {
  title: string;
  body: string;
};

export type SyncResult =
  | { status: 'scheduled'; count: number }
  | { status: 'cleared'; reason: 'off' | NotificationPermission };

/**
 * Plans the reminders and hands them to the platform. Without permission
 * every pending reminder is removed, so nothing stale can fire. Never logs
 * prayer data.
 */
export async function syncReminders(deps: {
  port: NotificationPort;
  settings: NotificationSettings;
  now: Date;
  today: LocalDate;
  day: (date: LocalDate) => DayPrayerTimes;
  recorded: (date: LocalDate) => ReadonlySet<PrayerId>;
  /** Excuse mode days get no reminders (NK-111). */
  excused?: (date: LocalDate) => boolean;
  text: ReminderText;
}): Promise<SyncResult> {
  const permission = await deps.port.permission();
  if (!deps.settings.enabled) {
    if (permission !== 'unsupported') await deps.port.replaceAll([]);
    return { status: 'cleared', reason: 'off' };
  }
  if (permission !== 'granted') {
    if (permission !== 'unsupported') await deps.port.replaceAll([]);
    return { status: 'cleared', reason: permission };
  }
  const plan = planNotifications({
    now: deps.now,
    today: deps.today,
    settings: deps.settings,
    day: deps.day,
    recorded: deps.recorded,
    excused: deps.excused,
  });
  await deps.port.replaceAll(
    plan.map((item) => ({
      id: item.id,
      at: item.at,
      sound: deps.settings.sound,
      ...deps.text(item),
    })),
  );
  return { status: 'scheduled', count: plan.length };
}
