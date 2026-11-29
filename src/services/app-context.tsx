import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { useTranslation } from 'react-i18next';
import {
  createPrayerSchedule,
  type PrayerSchedule,
} from '../application/prayer-schedule';
import { createPrayerTracking } from '../application/prayer-tracking';
import type { LocalDate } from '../domain/local-date';
import type { Settings } from '../domain/settings';
import { useClock } from './clock';
import {
  createRecordsStore,
  type DayRecords,
  type RecordsStore,
} from './records-store';
import { useStorage } from './storage-context';

export type AppState =
  | { status: 'loading' }
  | {
      status: 'ready';
      settings: Settings;
      schedule: PrayerSchedule;
      records: RecordsStore;
      updateSettings(change: (current: Settings) => Settings): Promise<void>;
    };

const AppContext = createContext<AppState>({ status: 'loading' });

/**
 * Loads the settings once storage is open and provides the prayer schedule
 * and the shared records store. A new schedule is created on every settings
 * change, so times follow a new location, time zone or method immediately.
 */
export function AppProvider({ children }: { children: ReactNode }) {
  const storage = useStorage();
  const clock = useClock();
  const { i18n } = useTranslation();
  const [settings, setSettings] = useState<Settings | null>(null);
  const settingsRef = useRef<Settings | null>(null);
  settingsRef.current = settings;

  const services = storage.status === 'ready' ? storage.services : null;

  useEffect(() => {
    if (!services) return;
    let active = true;
    services.settings.load().then(
      ({ settings: loaded, stored }) => {
        if (!active) return;
        setSettings(loaded);
        // Without saved settings the device language from i18n stays.
        if (stored && i18n.language !== loaded.language) {
          void i18n.changeLanguage(loaded.language);
        }
      },
      () => {
        // Settings that cannot be read leave the app on its loading state;
        // the storage error screen covers failures to open storage.
      },
    );
    return () => {
      active = false;
    };
  }, [services, i18n]);

  const records = useMemo(() => {
    if (!services) return null;
    return createRecordsStore(services.records, () =>
      createPrayerTracking({
        records: services.records,
        now: clock,
        timeZone: () => settingsRef.current?.timeZone ?? 'UTC',
      }),
    );
  }, [services, clock]);

  const schedule = useMemo(
    () => (settings ? createPrayerSchedule(settings) : null),
    [settings],
  );

  const updateSettings = useCallback(
    async (change: (current: Settings) => Settings) => {
      if (!services) return;
      const saved = await services.settings.update(change);
      setSettings(saved);
      if (i18n.language !== saved.language)
        await i18n.changeLanguage(saved.language);
    },
    [services, i18n],
  );

  const value: AppState =
    settings && schedule && records
      ? { status: 'ready', settings, schedule, records, updateSettings }
      : { status: 'loading' };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppState {
  return useContext(AppContext);
}

const EMPTY: DayRecords = { status: 'loading', prayers: new Set() };

/** Records of one local date, kept in sync across screens. */
export function useDayRecords(
  store: RecordsStore | null,
  date: LocalDate,
): DayRecords {
  useEffect(() => {
    if (store) void store.load(date);
  }, [store, date]);
  return useSyncExternalStore(
    store?.subscribe ?? (() => () => undefined),
    () => (store ? store.get(date) : EMPTY),
  );
}
