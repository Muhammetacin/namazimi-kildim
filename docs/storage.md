# Local storage

All data stays on the device; there is no account or cloud storage.

- **Port:** `src/application/storage.ts` (`Storage`, `StorageError` with kinds `quota`, `corrupt`, `unavailable`, `unsupportedVersion`). Error messages are fixed per kind and never contain prayer data.
- **Adapters:** `src/infrastructure/storage/` — SQLite via `expo-sqlite` on iOS/Android (`open-storage.ts`), IndexedDB on web (`open-storage.web.ts`), in-memory for tests.
- **Repositories and use cases:** `SettingsRepository`, `PrayerRecordRepository`, `OnboardingRepository`, `createPrayerTracking` (Kıldım/Geri al).
- **Composition root:** `src/services/storage-context.tsx` opens storage at startup and shows a Turkish error screen if it fails; the UI only uses the repositories from context. ESLint forbids UI, domain and application code from importing platform storage.

## Stored data

| Store            | Content                                                                                                                                                                       |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `prayer_records` | Local date (`YYYY-MM-DD` in the settings time zone), prayer (`fajr`, `dhuhr`, `asr`, `maghrib`, `isha`), recording instant (UTC). Unique per date + prayer.                   |
| `preferences`    | `settings`: current location only (no history), time zone, method, Asr school, high-latitude rule, notification options, language, time format. `onboarding`: completed flag. |
| `schema_version` | SQLite only; IndexedDB uses its native database version.                                                                                                                      |

A missing record means "not recorded", never "missed".

## Migrations

Migrations are numbered from 1, run forward only and are idempotent. SQLite applies all pending migrations and the version bump in one exclusive transaction; IndexedDB in its `versionchange` transaction. A failing migration changes nothing. A newer or malformed version opens with an error and the data is left untouched. Invalid stored rows are skipped and invalid settings fields fall back to defaults; nothing is deleted on read.

To add a migration, append version N to both `SQLITE_MIGRATIONS` and `INDEXEDDB_MIGRATIONS`, update `scripts/check-sqlite-schema.py` and add an upgrade test from N−1.
