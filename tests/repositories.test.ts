import { createOnboardingRepository } from '../src/application/onboarding-repository';
import { createPrayerRecordRepository } from '../src/application/prayer-record-repository';
import {
  InvalidSettingsError,
  createSettingsRepository,
} from '../src/application/settings-repository';
import { StorageError, type Storage } from '../src/application/storage';
import { localDate } from '../src/domain/local-date';
import { DEFAULT_SETTINGS, type Settings } from '../src/domain/settings';
import {
  createMemoryBackend,
  createMemoryStorage,
} from '../src/infrastructure/storage/memory-storage';
import { customSettings, record } from './storage/contract';

const d = localDate;

describe('SettingsRepository', () => {
  test('defaults follow Final Design v1.3', async () => {
    const settings = await createSettingsRepository(
      createMemoryStorage(),
    ).get();
    expect(settings).toBe(DEFAULT_SETTINGS);
    expect(settings).toMatchObject({
      location: { name: 'Evergem, Belçika' },
      timeZone: 'Europe/Brussels',
      method: 'diyanet',
      asrSchool: 'standard',
      timeFormat: '24h',
      language: 'tr',
    });
  });

  test('saves and reloads valid settings', async () => {
    const backend = createMemoryBackend();
    await createSettingsRepository(createMemoryStorage(backend)).save(
      customSettings,
    );
    await expect(
      createSettingsRepository(createMemoryStorage(backend)).get(),
    ).resolves.toEqual(customSettings);
  });

  test.each<[string, (s: Settings) => unknown]>([
    ['method', (s) => ({ ...s, method: 'shia' })],
    ['asrSchool', (s) => ({ ...s, asrSchool: 'maliki' })],
    ['highLatitudeRule', (s) => ({ ...s, highLatitudeRule: 'none' })],
    ['language', (s) => ({ ...s, language: 'pt' })],
    ['timeFormat', (s) => ({ ...s, timeFormat: '13h' })],
    ['timeZone', (s) => ({ ...s, timeZone: 'Mars/Olympus' })],
    ['location', (s) => ({ ...s, location: { ...s.location, latitude: 91 } })],
    [
      'location',
      (s) => ({ ...s, location: { ...s.location, longitude: NaN } }),
    ],
    ['location', (s) => ({ ...s, location: { ...s.location, name: '   ' } })],
    ['autoLocation', (s) => ({ ...s, autoLocation: 'yes' })],
    [
      'notifications.leadMinutes',
      (s) => ({ ...s, notifications: { ...s.notifications, leadMinutes: 10 } }),
    ],
    [
      'notifications.prayers.asr',
      (s) => ({
        ...s,
        notifications: {
          ...s.notifications,
          prayers: { ...s.notifications.prayers, asr: 1 },
        },
      }),
    ],
  ])('rejects an invalid %s and stores nothing', async (field, change) => {
    const storage = createMemoryStorage();
    const repository = createSettingsRepository(storage);
    const error = await repository
      .save(change(DEFAULT_SETTINGS) as Settings)
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(InvalidSettingsError);
    expect((error as InvalidSettingsError).fields).toEqual([field]);
    await expect(storage.readSettings()).resolves.toBeNull();
  });

  test('keeps valid fields and defaults invalid ones when loading', async () => {
    const backend = createMemoryBackend();
    backend.preferences.set('settings', {
      ...customSettings,
      method: 'removed-in-future',
      notifications: 'garbage',
    });
    const settings = await createSettingsRepository(
      createMemoryStorage(backend),
    ).get();
    expect(settings.method).toBe(DEFAULT_SETTINGS.method);
    expect(settings.notifications).toEqual(DEFAULT_SETTINGS.notifications);
    expect(settings.language).toBe('ar');
    expect(settings.location).toEqual(customSettings.location);
  });

  test('unreadable settings return defaults and are not overwritten', async () => {
    const writeSettings = jest.fn();
    const storage = {
      ...createMemoryStorage(),
      readSettings: () => Promise.reject(new StorageError('corrupt')),
      writeSettings,
    } as Storage;
    await expect(createSettingsRepository(storage).get()).resolves.toBe(
      DEFAULT_SETTINGS,
    );
    expect(writeSettings).not.toHaveBeenCalled();
  });

  test('other storage errors are propagated', async () => {
    const storage = {
      ...createMemoryStorage(),
      readSettings: () => Promise.reject(new StorageError('unavailable')),
    } as Storage;
    await expect(createSettingsRepository(storage).get()).rejects.toMatchObject(
      {
        kind: 'unavailable',
      },
    );
  });

  test('update applies a change to the current settings', async () => {
    const repository = createSettingsRepository(createMemoryStorage());
    const updated = await repository.update((s) => ({
      ...s,
      timeFormat: '12h',
    }));
    expect(updated).toEqual({ ...DEFAULT_SETTINGS, timeFormat: '12h' });
    await expect(repository.get()).resolves.toEqual(updated);
  });
});

describe('PrayerRecordRepository', () => {
  function setup() {
    const storage = createMemoryStorage();
    const listRecords = jest.spyOn(storage, 'listRecords');
    return { repository: createPrayerRecordRepository(storage), listRecords };
  }

  test('week, month and year each use a single range query', async () => {
    const { repository, listRecords } = setup();
    await repository.week(d('2026-11-28'));
    await repository.month(2028, 2);
    await repository.month(2026, 11);
    await repository.year(2026);
    expect(listRecords.mock.calls).toEqual([
      ['2026-11-23', '2026-11-29'],
      ['2028-02-01', '2028-02-29'],
      ['2026-11-01', '2026-11-30'],
      ['2026-01-01', '2026-12-31'],
    ]);
  });

  test('saves, queries and removes records', async () => {
    const { repository } = setup();
    await repository.save(record('2026-11-30', 'fajr'));
    await repository.save(record('2026-12-01', 'fajr'));
    await expect(repository.month(2026, 11)).resolves.toEqual([
      record('2026-11-30', 'fajr'),
    ]);
    await expect(repository.week(d('2026-12-03'))).resolves.toHaveLength(2);
    await expect(repository.remove(d('2026-11-30'), 'fajr')).resolves.toBe(
      true,
    );
    await expect(repository.year(2026)).resolves.toEqual([
      record('2026-12-01', 'fajr'),
    ]);
  });

  test('rejects invalid ranges', async () => {
    const { repository } = setup();
    await expect(
      repository.range(d('2026-11-29'), d('2026-11-28')),
    ).rejects.toThrow(RangeError);
    await expect(repository.month(2026, 13)).rejects.toThrow(RangeError);
  });
});

describe('OnboardingRepository', () => {
  test('is not completed until completed', async () => {
    const backend = createMemoryBackend();
    const repository = createOnboardingRepository(createMemoryStorage(backend));
    await expect(repository.get()).resolves.toEqual({
      completed: false,
      trackerHintSeen: false,
    });
    await repository.complete();
    await expect(
      createOnboardingRepository(createMemoryStorage(backend)).get(),
    ).resolves.toEqual({ completed: true, trackerHintSeen: false });
    // The one-time Saat tip is remembered next to it (NK-089).
    await createOnboardingRepository(
      createMemoryStorage(backend),
    ).dismissTrackerHint();
    await expect(
      createOnboardingRepository(createMemoryStorage(backend)).get(),
    ).resolves.toEqual({ completed: true, trackerHintSeen: true });
  });

  test('unreadable state counts as not completed', async () => {
    const backend = createMemoryBackend();
    backend.preferences.set('onboarding', 'yes');
    await expect(
      createOnboardingRepository(createMemoryStorage(backend)).get(),
    ).resolves.toEqual({ completed: false, trackerHintSeen: false });
  });
});

test('onboarding keeps its start date when the tracker tip is closed (NK-104)', async () => {
  const storage = createMemoryStorage(createMemoryBackend());
  const onboarding = createOnboardingRepository(storage);
  await onboarding.complete(localDate('2026-11-20'));
  await onboarding.dismissTrackerHint();
  expect(await onboarding.get()).toEqual({
    completed: true,
    trackerHintSeen: true,
    startedOn: '2026-11-20',
  });
  await storage.writeOnboarding({ completed: true, startedOn: 'x' } as never);
  expect((await onboarding.get()).startedOn).toBeUndefined();
});
