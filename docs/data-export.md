# Backup file (NK-051)

Ayarlar → Veri ve gizlilik → "Verileri dışa aktar" writes everything the user entered to one JSON file. Nothing leaves the device unless the user shares the file: native platforms open the system share sheet (the file is written to the app cache first), the web downloads it.

```json
{
  "format": "namazimi-kildim-export",
  "version": 1,
  "exportedAt": "2026-11-29T12:00:00.000Z",
  "settings": {
    "location": {
      "name": "Evergem, Belçika",
      "latitude": 51.113,
      "longitude": 3.71,
      "countryCode": "BE"
    },
    "…": "…"
  },
  "records": [
    {
      "date": "2026-11-28",
      "prayer": "fajr",
      "recordedAt": "2026-11-28T06:30:00.000Z"
    }
  ]
}
```

- `settings` has the shape of `Settings` (`src/domain/settings.ts`); `records` are sorted by date and prayer. File name: `namazimi-kildim-YYYY-MM-DD.json`.
- An empty install exports the default settings and `"records": []`.

## Import (owner decision 2026-11-29: part of the MVP)

"Verileri içe aktar" picks a file, validates it and asks for confirmation:

- Wrong JSON, another format or a missing `records` array is rejected; a file with a higher `version` asks to update the app first.
- Records are merged: a record for the same date and prayer that already exists is kept unchanged (no duplicates). Invalid entries and records dated after today are skipped and counted.
- Settings are replaced by those in the file; invalid fields fall back to the defaults.
- After the import, every open screen re-reads its records.

Tests: `tests/data-transfer.test.ts` (schema, empty export, round trip, rejection) and `tests/settings-screens.test.tsx` (share sheet, confirmation, merge report, wrong file, cancel).
