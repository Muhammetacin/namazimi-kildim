import { StorageError } from '../../application/storage';

/**
 * Stored data is deliberately minimal: per record the local date, prayer and
 * time of recording; one settings document (current location only, no
 * history); the onboarding state.
 */
export const RECORDS_TABLE = 'prayer_records';
export const PREFERENCES_TABLE = 'preferences';
export const SETTINGS_KEY = 'settings';
export const ONBOARDING_KEY = 'onboarding';
export const ABDEST_KEY = 'abdest';

export type VersionedMigration = { readonly version: number };

/**
 * Returns the forward migrations still to apply. Throws without touching
 * stored data when the stored version is malformed (`corrupt`) or newer than
 * this app (`unsupportedVersion`).
 */
export function migrationsToRun<M extends VersionedMigration>(
  current: unknown,
  migrations: readonly M[],
): M[] {
  migrations.forEach((migration, index) => {
    if (migration.version !== index + 1) {
      throw new Error('Migrations must be numbered consecutively from 1');
    }
  });
  const latest = migrations.length;
  if (
    typeof current !== 'number' ||
    !Number.isInteger(current) ||
    current < 0
  ) {
    throw new StorageError('corrupt');
  }
  if (current > latest) throw new StorageError('unsupportedVersion');
  return migrations.slice(current);
}
