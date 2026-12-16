import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AppState } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  syncReminders,
  type ExactAlarmState,
  type NotificationPermission,
  type NotificationPort,
  type ReminderText,
} from '../application/reminders';
import { addDays, type LocalDate } from '../domain/local-date';
import type { PrayerId } from '../domain/prayer';
import { createNotificationPort } from '../infrastructure/notifications/notifications';
import { useApp } from './app-context';
import { useClock, useNow } from './clock';
import { isExcused } from '../domain/excuse';

export type RemindersState = {
  /** null until the first check. */
  permission: NotificationPermission | null;
  exactAlarm: ExactAlarmState | null;
  /** Asks the system (only when it may still ask) and re-plans. */
  request(): Promise<NotificationPermission>;
  openAppSettings(): Promise<void>;
  openExactAlarmSettings(): Promise<void>;
};

const RemindersContext = createContext<RemindersState>({
  permission: null,
  exactAlarm: null,
  request: async () => 'unsupported',
  openAppSettings: async () => undefined,
  openExactAlarmSettings: async () => undefined,
});

export function useReminders(): RemindersState {
  return useContext(RemindersContext);
}

const DEBOUNCE_MS = 400;

/**
 * Keeps the pending local reminders in line with the app (NK-053–NK-056):
 * re-plans on start and return to the foreground, on a settings change, on
 * every record change (Kıldım cancels that prayer's end reminder, undo plans
 * it again) and when the local date changes. Nothing is planned before
 * onboarding is finished.
 */
export function RemindersProvider({
  children,
  port: injected,
}: {
  children: ReactNode;
  port?: NotificationPort;
}) {
  const app = useApp();
  const { t } = useTranslation();
  const clock = useClock();
  const now = useNow();
  const tRef = useRef(t);
  tRef.current = t;
  const port = useMemo(
    () =>
      injected ??
      createNotificationPort(() => ({
        soft: tRef.current('reminders.channels.soft'),
        default: tRef.current('reminders.channels.default'),
        silent: tRef.current('reminders.channels.silent'),
      })),
    [injected],
  );
  const [permission, setPermission] = useState<NotificationPermission | null>(
    null,
  );
  const [exactAlarm, setExactAlarm] = useState<ExactAlarmState | null>(null);
  const [recordsVersion, setRecordsVersion] = useState(0);
  const [foreground, setForeground] = useState(0);

  const ready = app.status === 'ready' && app.onboarded ? app : null;
  // One sync at a time; changes during a sync start one more afterwards.
  const running = useRef<Promise<unknown>>(Promise.resolve());
  const today = ready ? ready.schedule.today(now) : null;

  const refresh = useCallback(async () => {
    try {
      const [p, e] = await Promise.all([port.permission(), port.exactAlarm()]);
      setPermission(p);
      setExactAlarm(e);
      return p;
    } catch {
      return 'unsupported' as const;
    }
  }, [port]);

  useEffect(() => {
    void refresh();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      // The user may have changed the permission in the system settings.
      void refresh();
      setForeground((n) => n + 1);
    });
    return () => subscription.remove();
  }, [refresh]);

  // Before onboarding (fresh install, or after "Tüm verileri sil") no
  // reminder may stay scheduled.
  const unboarded = app.status === 'ready' && !app.onboarded;
  useEffect(() => {
    if (!unboarded || !permission || permission === 'unsupported') return;
    running.current = running.current
      .then(() => port.replaceAll([]))
      .catch(() => undefined);
  }, [unboarded, permission, port]);

  const records = ready?.records;
  useEffect(
    () => records?.subscribe(() => setRecordsVersion((n) => n + 1)),
    [records],
  );

  const text: ReminderText = useCallback((item) => {
    const translate = tRef.current;
    const prayer = translate(`prayers.${item.prayer}`);
    if (item.kind === 'end')
      return {
        title: translate('reminders.endSoon', {
          prayer,
          minutes: item.minutesBefore,
        }),
        body: translate('reminders.endBody'),
      };
    return {
      title:
        item.minutesBefore === 0
          ? translate('reminders.startNow', { prayer })
          : translate('reminders.startSoon', {
              prayer,
              minutes: item.minutesBefore,
            }),
      body: translate('reminders.startBody'),
    };
  }, []);

  const settings = ready?.settings;
  const schedule = ready?.schedule;
  const repository = ready?.repository;
  useEffect(() => {
    if (!settings || !schedule || !repository || !today || !permission) return;
    const timer = setTimeout(() => {
      running.current = running.current.then(async () => {
        try {
          const from = addDays(today, -1);
          const list = await repository.range(from, addDays(today, 3));
          const byDate = new Map<LocalDate, Set<PrayerId>>();
          for (const r of list) {
            const set = byDate.get(r.date) ?? new Set<PrayerId>();
            set.add(r.prayer);
            byDate.set(r.date, set);
          }
          await syncReminders({
            port,
            settings: settings.notifications,
            now: clock(),
            today,
            day: (date) => schedule.day(date),
            recorded: (date) => byDate.get(date) ?? new Set(),
            excused: (date) => isExcused(settings.excuse, date),
            text,
          });
        } catch {
          // A failed plan is retried on the next change; never logged.
        }
      });
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [
    settings,
    schedule,
    repository,
    today,
    permission,
    recordsVersion,
    foreground,
    port,
    clock,
    text,
  ]);

  const value = useMemo<RemindersState>(
    () => ({
      permission,
      exactAlarm,
      async request() {
        const current = await port.permission();
        const result =
          current === 'undetermined' || current === 'denied'
            ? await port.requestPermission()
            : current;
        await refresh();
        return result;
      },
      openAppSettings: () => port.openAppSettings(),
      openExactAlarmSettings: () => port.openExactAlarmSettings(),
    }),
    [permission, exactAlarm, port, refresh],
  );

  return (
    <RemindersContext.Provider value={value}>
      {children}
    </RemindersContext.Provider>
  );
}
