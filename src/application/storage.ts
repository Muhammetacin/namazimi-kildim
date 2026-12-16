import type { LocalDate } from '../domain/local-date';
import type { PrayerId } from '../domain/prayer';
import type { PrayerRecord } from '../domain/prayer-record';
import type { Settings } from '../domain/settings';

export type StorageErrorKind =
  /** The device or browser refused the write because storage is full. */
  | 'quota'
  /** Stored data or the database file cannot be read. Nothing is deleted. */
  | 'corrupt'
  /** Storage cannot be opened (disabled, private browsing, OS failure). */
  | 'unavailable'
  /** The data was written by a newer app version. Nothing is deleted. */
  | 'unsupportedVersion';

const MESSAGES: Record<StorageErrorKind, string> = {
  quota: 'Storage is full',
  corrupt: 'Stored data is unreadable',
  unavailable: 'Storage is unavailable',
  unsupportedVersion: 'Stored data uses a newer schema version',
};

/**
 * Error raised by every storage adapter. The message is fixed per kind and
 * never contains personal prayer data; `cause` is kept for debugging only and
 * must not be logged.
 */
export class StorageError extends Error {
  readonly kind: StorageErrorKind;
  readonly cause?: unknown;

  constructor(kind: StorageErrorKind, cause?: unknown) {
    super(MESSAGES[kind]);
    this.name = 'StorageError';
    this.kind = kind;
    this.cause = cause;
  }
}

export function isStorageError(error: unknown): error is StorageError {
  return error instanceof StorageError;
}

export type OnboardingState = {
  readonly completed: boolean;
  /** The one-time "tap a circle" tip on Saat was closed (NK-089). */
  readonly trackerHintSeen?: boolean;
  /** Local date onboarding was finished: tracking starts here (NK-104). */
  readonly startedOn?: LocalDate;
};

export type PutRecordResult = 'created' | 'exists';

/** `best-effort`: the platform may evict data (for example Safari ITP). */
export type StoragePersistence = 'persistent' | 'best-effort';

/**
 * Platform-independent storage port. Implemented by the SQLite (native),
 * IndexedDB (web) and in-memory adapters; all must pass the same contract
 * tests in `tests/storage`.
 */
export interface Storage {
  /** Records with `from <= date <= to`, ordered by date then prayer order. */
  listRecords(from: LocalDate, to: LocalDate): Promise<PrayerRecord[]>;
  /** Idempotent: an existing (date, prayer) record is kept unchanged. */
  putRecord(record: PrayerRecord): Promise<PutRecordResult>;
  /** Returns whether a record was removed. */
  deleteRecord(date: LocalDate, prayer: PrayerId): Promise<boolean>;
  /** Local date of the oldest record, or null when there are none. */
  earliestRecordDate(): Promise<LocalDate | null>;
  /** Raw stored settings or null; repositories validate the value. */
  readSettings(): Promise<unknown>;
  writeSettings(settings: Settings): Promise<void>;
  readOnboarding(): Promise<unknown>;
  writeOnboarding(state: OnboardingState): Promise<void>;
  /**
   * Deletes every record, the settings and the onboarding state in one step
   * ("Tüm verileri sil", owner decision 2026-11-30). The schema stays.
   */
  clearAll(): Promise<void>;
  persistence(): Promise<StoragePersistence>;
  close(): Promise<void>;
}
