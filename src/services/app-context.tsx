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
import type { PrayerRecordRepository } from '../application/prayer-record-repository';
import { createPrayerTracking } from '../application/prayer-tracking';
import type { LocalDate } from '../domain/local-date';
import type { PrayerId } from '../domain/prayer';
import { prayersByDate } from '../domain/statistics';
import type { Settings } from '../domain/settings';
import { isLanguage } from '../i18n';
import { useClock } from './clock';
import {
  createRecordsStore,
  type DayRecords,
  type RecordsStore,
} from './records-store';
import { useStorage, type StorageServices } from './storage-context';

export type AppState =
  | { status: 'loading' }
  | {
      status: 'ready';
      settings: Settings;
      schedule: PrayerSchedule;
      records: RecordsStore;
      repository: PrayerRecordRepository;
      services: StorageServices;
      /** First-launch onboarding finished (NK-050). */
      onboarded: boolean;
      completeOnboarding(): Promise<void>;
      /** Show the one-time "tap a circle" tip on Saat (NK-089). */
      trackerHint: boolean;
      dismissTrackerHint(): void;
      /** Day onboarding was finished, if known (NK-104). */
      startedOn: LocalDate | null;
      /**
       * Deletes every record and the settings, and starts onboarding again
       * ("Tüm verileri sil", owner decision 2026-11-30).
       */
      resetAll(): Promise<void>;
      /** Re-reads settings saved outside `updateSettings` (GPS use case). */
      reloadSettings(): Promise<void>;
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
  const [onboarded, setOnboarded] = useState<boolean | null>(null);
  const [trackerHint, setTrackerHint] = useState(false);
  const [startedOn, setStartedOn] = useState<LocalDate | null>(null);
  const settingsRef = useRef<Settings | null>(null);
  settingsRef.current = settings;

  const services = storage.status === 'ready' ? storage.services : null;

  useEffect(() => {
    if (!services) return;
    let active = true;
    services.onboarding.get().then(
      (state) => {
        if (!active) return;
        setOnboarded(state.completed);
        setTrackerHint(!state.trackerHintSeen);
        setStartedOn(state.startedOn ?? null);
      },
      () => active && setOnboarded(false),
    );
    services.settings.load().then(
      ({ settings: loaded, stored }) => {
        if (!active) return;
        // Before the first save the app follows the device language (i18n),
        // so the language cards show what is on screen (NK-045).
        setSettings(
          stored || !isLanguage(i18n.language)
            ? loaded
            : { ...loaded, language: i18n.language },
        );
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

  // Changes are applied one after another: two quick taps both read and
  // write the stored settings, and in parallel the second would overwrite
  // the first (lost update).
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const updateSettings = useCallback(
    (change: (current: Settings) => Settings) => {
      const run = queue.current.then(async () => {
        if (!services) return;
        const saved = await services.settings.update(change);
        setSettings(saved);
        if (i18n.language !== saved.language)
          await i18n.changeLanguage(saved.language);
      });
      queue.current = run.catch(() => undefined);
      return run;
    },
    [services, i18n],
  );

  const reloadSettings = useCallback(async () => {
    if (!services) return;
    setSettings(await services.settings.get());
  }, [services]);

  const completeOnboarding = useCallback(async () => {
    if (!services) return;
    // Tracking starts today: earlier days are not "0" (NK-104).
    const today = schedule?.today(clock()) ?? null;
    await services.onboarding.complete(today ?? undefined);
    setStartedOn(today);
    setOnboarded(true);
  }, [services, schedule, clock]);

  const dismissTrackerHint = useCallback(() => {
    setTrackerHint(false);
    void services?.onboarding.dismissTrackerHint().catch(() => undefined);
  }, [services]);

  const resetAll = useCallback(async () => {
    if (!services || !records) return;
    await services.storage.clearAll();
    await records.reloadAll();
    const { settings: fresh } = await services.settings.load();
    // Like a first launch: unsaved defaults in the language on screen.
    setSettings(
      isLanguage(i18n.language) ? { ...fresh, language: i18n.language } : fresh,
    );
    setOnboarded(false);
    setTrackerHint(true);
    setStartedOn(null);
  }, [services, records, i18n]);

  const value: AppState =
    settings && schedule && records && services && onboarded !== null
      ? {
          status: 'ready',
          settings,
          schedule,
          records,
          repository: services.records,
          services,
          onboarded,
          completeOnboarding,
          trackerHint,
          dismissTrackerHint,
          startedOn,
          resetAll,
          reloadSettings,
          updateSettings,
        }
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

export type RangeCounts = {
  status: 'loading' | 'ready' | 'error';
  counts: ReadonlyMap<LocalDate, number>;
  /** Which prayers were recorded per day (per-prayer statistics, NK-097). */
  prayers: ReadonlyMap<LocalDate, ReadonlySet<PrayerId>>;
};

/**
 * Recorded prayers per day in an inclusive range. The range is read once from
 * storage; days the records store already knows (marked or undone in this
 * session) override it, so the heatmap follows Kıldım and Geri al at once.
 */
export function useRangeCounts(
  repository: PrayerRecordRepository,
  store: RecordsStore,
  from: LocalDate,
  to: LocalDate,
): RangeCounts {
  const [base, setBase] = useState<{
    status: RangeCounts['status'];
    prayers: ReadonlyMap<LocalDate, ReadonlySet<PrayerId>>;
  }>({ status: 'loading', prayers: new Map() });
  const version = useSyncExternalStore(store.subscribe, () => store.version());
  const epoch = store.epoch();

  useEffect(() => {
    let active = true;
    setBase({ status: 'loading', prayers: new Map() });
    repository.range(from, to).then(
      (records) =>
        active && setBase({ status: 'ready', prayers: prayersByDate(records) }),
      () => active && setBase({ status: 'error', prayers: new Map() }),
    );
    return () => {
      active = false;
    };
  }, [repository, from, to, epoch]);

  return useMemo(() => {
    const prayers = new Map(base.prayers);
    for (const [date, day] of store.known()) {
      if (date < from || date > to || day.status !== 'ready') continue;
      if (day.prayers.size) prayers.set(date, day.prayers);
      else prayers.delete(date);
    }
    const counts = new Map(
      [...prayers].map(([date, set]) => [date, set.size] as const),
    );
    return { status: base.status, counts, prayers };
    // `version` changes whenever the store does.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [base, store, from, to, version]);
}

/**
 * First tracked day (NK-104): the day onboarding was finished, or an older
 * recorded day (imported or marked later). Null when neither is known yet;
 * days before it are not counted and look neutral on the heatmap.
 */
export function useTrackingStart(
  app: Extract<AppState, { status: 'ready' }>,
): LocalDate | null {
  const [earliest, setEarliest] = useState<LocalDate | null>(null);
  const version = useSyncExternalStore(app.records.subscribe, () =>
    app.records.version(),
  );
  const storage = app.services.storage;
  useEffect(() => {
    let active = true;
    storage.earliestRecordDate().then(
      (date) => active && setEarliest(date),
      () => undefined,
    );
    return () => {
      active = false;
    };
  }, [storage, version]);
  const { startedOn } = app;
  if (!startedOn) return earliest;
  if (!earliest) return startedOn;
  return earliest < startedOn ? earliest : startedOn;
}
