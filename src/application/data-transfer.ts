import { decodeAbdestCounts, type AbdestCounts } from '../domain/abdest';
import { compareLocalDates, type LocalDate } from '../domain/local-date';
import {
  compareRecords,
  decodePrayerRecord,
  type PrayerRecord,
} from '../domain/prayer-record';
import { decodeSettings, type Settings } from '../domain/settings';
import type { PrayerRecordRepository } from './prayer-record-repository';
import type { SettingsRepository } from './settings-repository';

/**
 * Local backup file (NK-051). Versioned so a later app can still read it.
 * It contains only what the user entered: settings, prayer records and the
 * abdest count per day (optional: files from version 1.0.0 have none).
 */
export const EXPORT_FORMAT = 'namazimi-kildim-export';
export const EXPORT_VERSION = 1;

export type ExportFile = {
  readonly format: typeof EXPORT_FORMAT;
  readonly version: typeof EXPORT_VERSION;
  readonly exportedAt: string;
  readonly settings: Settings;
  readonly records: readonly PrayerRecord[];
  readonly abdest?: AbdestCounts;
};

const FIRST = '1900-01-01' as LocalDate;
const LAST = '9999-12-31' as LocalDate;

export async function createExport(deps: {
  settings: SettingsRepository;
  records: PrayerRecordRepository;
  abdest?: AbdestCounts;
  now: () => Date;
}): Promise<ExportFile> {
  const [settings, records] = await Promise.all([
    deps.settings.get(),
    deps.records.range(FIRST, LAST),
  ]);
  return {
    format: EXPORT_FORMAT,
    version: EXPORT_VERSION,
    exportedAt: deps.now().toISOString(),
    settings,
    records: [...records].sort(compareRecords),
    abdest: deps.abdest ?? {},
  };
}

export function exportFileName(today: LocalDate): string {
  return `namazimi-kildim-${today}.json`;
}

export function serializeExport(file: ExportFile): string {
  return `${JSON.stringify(file, null, 2)}\n`;
}

export type ParsedImport =
  | {
      ok: true;
      settings: Settings;
      records: PrayerRecord[];
      abdest: AbdestCounts;
      /** Entries that were not valid records; they are not imported. */
      invalid: number;
    }
  | { ok: false; reason: 'notJson' | 'wrongFormat' | 'newerVersion' };

/** Validates an untrusted file. Never throws. */
export function parseImport(text: string): ParsedImport {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, reason: 'notJson' };
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return { ok: false, reason: 'wrongFormat' };
  }
  const file = raw as Record<string, unknown>;
  if (file.format !== EXPORT_FORMAT || typeof file.version !== 'number') {
    return { ok: false, reason: 'wrongFormat' };
  }
  if (file.version > EXPORT_VERSION)
    return { ok: false, reason: 'newerVersion' };
  if (
    !Number.isInteger(file.version) ||
    file.version < 1 ||
    !Array.isArray(file.records)
  ) {
    return { ok: false, reason: 'wrongFormat' };
  }
  const records: PrayerRecord[] = [];
  let invalid = 0;
  for (const entry of file.records) {
    const record = decodePrayerRecord(entry);
    if (record) records.push(record);
    else invalid += 1;
  }
  return {
    ok: true,
    settings: decodeSettings(file.settings).value,
    records,
    abdest: decodeAbdestCounts(file.abdest),
    invalid,
  };
}

export type ImportResult = {
  /** New records written. */
  readonly added: number;
  /** Records already present (same date and prayer); left unchanged. */
  readonly existing: number;
  /** Invalid entries and records dated after today. */
  readonly skipped: number;
};

/**
 * Merges the records (no duplicates, existing records win) and restores the
 * settings of the file. Records after `today` are skipped: the future cannot
 * be recorded (NK-036).
 */
export async function importData(
  deps: {
    records: PrayerRecordRepository;
    /** Stores the restored settings (the app context applies them at once). */
    saveSettings: (settings: Settings) => Promise<void>;
    /** Merges the abdest counts (a day never goes down). */
    mergeAbdest?: (counts: AbdestCounts) => Promise<void>;
  },
  parsed: Extract<ParsedImport, { ok: true }>,
  today: LocalDate,
): Promise<ImportResult> {
  let added = 0;
  let existing = 0;
  let skipped = parsed.invalid;
  for (const record of parsed.records) {
    if (compareLocalDates(record.date, today) > 0) {
      skipped += 1;
      continue;
    }
    const outcome = await deps.records.save(record);
    if (outcome === 'created') added += 1;
    else existing += 1;
  }
  await deps.saveSettings(parsed.settings);
  const pastAbdest = Object.fromEntries(
    Object.entries(parsed.abdest).filter(
      ([date]) => compareLocalDates(date as LocalDate, today) <= 0,
    ),
  );
  if (deps.mergeAbdest && Object.keys(pastAbdest).length > 0)
    await deps.mergeAbdest(pastAbdest);
  return { added, existing, skipped };
}

/** Platform file access for the backup: share sheet / download and file picker. */
export type FileTransferPort = {
  /** Offers the file to the user (share sheet on native, download on web). */
  share(fileName: string, text: string): Promise<void>;
  /** Lets the user pick a file; null when cancelled. */
  pick(): Promise<string | null>;
};
