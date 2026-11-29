import type { PrayerRecordRepository } from '../application/prayer-record-repository';
import type { PrayerTracking } from '../application/prayer-tracking';
import type { LocalDate } from '../domain/local-date';
import type { PrayerId } from '../domain/prayer';

export type DayRecords = {
  readonly status: 'loading' | 'ready' | 'error';
  /** Prayers recorded on the day. Absence means "not recorded". */
  readonly prayers: ReadonlySet<PrayerId>;
};

const LOADING: DayRecords = { status: 'loading', prayers: new Set() };

/**
 * Shared cache of records per local date, so the clock and the times screen
 * always show the same state. Writes go through the Kıldım/Geri al use cases.
 */
export type RecordsStore = {
  get(date: LocalDate): DayRecords;
  subscribe(listener: () => void): () => void;
  load(date: LocalDate): Promise<void>;
  mark(date: LocalDate, prayer: PrayerId): Promise<void>;
  toggle(date: LocalDate, prayer: PrayerId): Promise<void>;
  /** Increases on every change (for useSyncExternalStore snapshots). */
  version(): number;
  /** Every day currently cached. */
  known(): Iterable<[LocalDate, DayRecords]>;
  /** Increases when all data may have changed (import); ranges refetch. */
  epoch(): number;
  /** Re-reads every cached day, e.g. after an import. */
  reloadAll(): Promise<void>;
};

export function createRecordsStore(
  records: PrayerRecordRepository,
  tracking: () => PrayerTracking,
): RecordsStore {
  const days = new Map<LocalDate, DayRecords>();
  const listeners = new Set<() => void>();
  let version = 0;
  let epoch = 0;
  const notify = () => {
    version += 1;
    listeners.forEach((listener) => listener());
  };
  const set = (date: LocalDate, value: DayRecords) => {
    days.set(date, value);
    notify();
  };

  async function load(date: LocalDate) {
    try {
      const list = await records.range(date, date);
      set(date, {
        status: 'ready',
        prayers: new Set(list.map((r) => r.prayer)),
      });
    } catch {
      set(date, {
        status: 'error',
        prayers: days.get(date)?.prayers ?? new Set(),
      });
    }
  }

  async function write(date: LocalDate, prayer: PrayerId, recorded: boolean) {
    const before = days.get(date)?.prayers ?? new Set<PrayerId>();
    const after = new Set(before);
    if (recorded) after.add(prayer);
    else after.delete(prayer);
    set(date, { status: 'ready', prayers: after }); // optimistic
    try {
      if (recorded) await tracking().markPrayed(date, prayer);
      else await tracking().undo(date, prayer);
    } catch (error) {
      set(date, { status: 'ready', prayers: before });
      throw error;
    }
  }

  return {
    get: (date) => days.get(date) ?? LOADING,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    load,
    version: () => version,
    epoch: () => epoch,
    async reloadAll() {
      epoch += 1;
      await Promise.all([...days.keys()].map(load));
      notify();
    },
    known: () => days.entries(),
    mark: (date, prayer) => write(date, prayer, true),
    toggle: (date, prayer) =>
      write(date, prayer, !(days.get(date)?.prayers.has(prayer) ?? false)),
  };
}
