import {
  createExport,
  EXPORT_FORMAT,
  EXPORT_VERSION,
  exportFileName,
  importData,
  parseImport,
  serializeExport,
} from '../src/application/data-transfer';
import { createPrayerRecordRepository } from '../src/application/prayer-record-repository';
import { createSettingsRepository } from '../src/application/settings-repository';
import { chevrons } from '../src/components/direction';
import { localDate } from '../src/domain/local-date';
import { DEFAULT_SETTINGS } from '../src/domain/settings';
import { createMemoryStorage } from '../src/infrastructure/storage/memory-storage';

const repos = () => {
  const storage = createMemoryStorage();
  return {
    settings: createSettingsRepository(storage),
    records: createPrayerRecordRepository(storage),
  };
};
const now = () => new Date('2026-11-29T12:00:00Z');

test('empty export: schema, version, defaults and no records', async () => {
  const file = await createExport({ ...repos(), now });
  expect(file).toEqual({
    format: EXPORT_FORMAT,
    version: EXPORT_VERSION,
    exportedAt: '2026-11-29T12:00:00.000Z',
    settings: DEFAULT_SETTINGS,
    records: [],
  });
  expect(exportFileName(localDate('2026-11-29'))).toBe(
    'namazimi-kildim-2026-11-29.json',
  );
  expect(JSON.parse(serializeExport(file))).toEqual(file);
});

test('round trip: export → import into an empty install gives the same data', async () => {
  const source = repos();
  await source.records.save({
    date: localDate('2026-11-27'),
    prayer: 'isha',
    recordedAt: '2026-11-27T20:00:00.000Z',
  });
  await source.records.save({
    date: localDate('2026-11-28'),
    prayer: 'fajr',
    recordedAt: '2026-11-28T06:00:00.000Z',
  });
  await source.settings.save({
    ...DEFAULT_SETTINGS,
    language: 'nl',
    timeFormat: '12h',
  });
  const text = serializeExport(await createExport({ ...source, now }));

  const target = repos();
  const parsed = parseImport(text);
  if (!parsed.ok) throw new Error('parse');
  const result = await importData(
    {
      records: target.records,
      saveSettings: async (s) => void (await target.settings.save(s)),
    },
    parsed,
    localDate('2026-11-29'),
  );
  expect(result).toEqual({ added: 2, existing: 0, skipped: 0 });
  expect(await createExport({ ...target, now })).toEqual(
    await createExport({ ...source, now }),
  );
  // A second import adds nothing.
  expect(
    await importData(
      { records: target.records, saveSettings: async () => undefined },
      parsed,
      localDate('2026-11-29'),
    ),
  ).toEqual({ added: 0, existing: 2, skipped: 0 });
});

test.each([
  ['', 'notJson'],
  ['[]', 'wrongFormat'],
  ['{"format":"other","version":1,"records":[]}', 'wrongFormat'],
  [`{"format":"${EXPORT_FORMAT}","version":1}`, 'wrongFormat'],
  [`{"format":"${EXPORT_FORMAT}","version":0,"records":[]}`, 'wrongFormat'],
  [`{"format":"${EXPORT_FORMAT}","version":2,"records":[]}`, 'newerVersion'],
])('rejects %s as %s', (text, reason) => {
  expect(parseImport(text)).toEqual({ ok: false, reason });
});

test('invalid settings fields fall back to defaults; invalid records are counted', () => {
  const parsed = parseImport(
    JSON.stringify({
      format: EXPORT_FORMAT,
      version: 1,
      settings: { method: 'x' },
      records: [{}, 1],
    }),
  );
  expect(parsed).toEqual({
    ok: true,
    settings: DEFAULT_SETTINGS,
    records: [],
    invalid: 2,
  });
});

test('RTL: chevrons point in the reading direction', () => {
  expect(chevrons(false)).toEqual({ back: '‹', forward: '›' });
  expect(chevrons(true)).toEqual({ back: '›', forward: '‹' });
});
