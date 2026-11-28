import { createPrayerRecordRepository } from '../src/application/prayer-record-repository';
import {
  PrayerTrackingError,
  createPrayerTracking,
} from '../src/application/prayer-tracking';
import { localDate } from '../src/domain/local-date';
import { createMemoryStorage } from '../src/infrastructure/storage/memory-storage';

function setup(now: string, timeZone = 'Europe/Brussels') {
  const records = createPrayerRecordRepository(createMemoryStorage());
  let instant = new Date(now);
  const tracking = createPrayerTracking({
    records,
    now: () => instant,
    timeZone: () => timeZone,
  });
  return {
    records,
    tracking,
    setNow: (value: string) => {
      instant = new Date(value);
    },
  };
}

const reason = (promise: Promise<unknown>) =>
  promise.then(
    () => null,
    (error: unknown) =>
      error instanceof PrayerTrackingError ? error.reason : error,
  );

test('Kıldım is idempotent and keeps the first recording time', async () => {
  const { tracking, records, setNow } = setup('2026-11-28T06:45:00.000Z');
  await expect(tracking.markPrayed('2026-11-28', 'fajr')).resolves.toBe(
    'created',
  );
  setNow('2026-11-28T06:46:00.000Z');
  await expect(tracking.markPrayed('2026-11-28', 'fajr')).resolves.toBe(
    'exists',
  );
  await expect(records.week(localDate('2026-11-28'))).resolves.toEqual([
    {
      date: '2026-11-28',
      prayer: 'fajr',
      recordedAt: '2026-11-28T06:45:00.000Z',
    },
  ]);
});

test('Geri al removes the record so the prayer is unrecorded again', async () => {
  const { tracking, records } = setup('2026-11-28T12:00:00.000Z');
  await tracking.markPrayed('2026-11-28', 'dhuhr');
  await expect(tracking.undo('2026-11-28', 'dhuhr')).resolves.toBe(true);
  await expect(tracking.undo('2026-11-28', 'dhuhr')).resolves.toBe(false);
  // No record is stored for "not prayed": absence only means unrecorded.
  await expect(records.year(2026)).resolves.toEqual([]);
});

test('rejects future local dates but allows today and the past', async () => {
  const { tracking } = setup('2026-11-28T12:00:00.000Z');
  expect(tracking.today()).toBe('2026-11-28');
  await expect(reason(tracking.markPrayed('2026-11-29', 'fajr'))).resolves.toBe(
    'futureDate',
  );
  await expect(
    reason(tracking.markPrayed('2026-11-28', 'isha')),
  ).resolves.toBeNull();
  await expect(
    reason(tracking.markPrayed('2025-01-01', 'isha')),
  ).resolves.toBeNull();
});

test('today follows the prayer time zone, not UTC', async () => {
  // 21:30 UTC on the 28th is 00:30 on the 29th in Istanbul.
  const { tracking } = setup('2026-11-28T21:30:00.000Z', 'Europe/Istanbul');
  expect(tracking.today()).toBe('2026-11-29');
  await expect(tracking.markPrayed('2026-11-29', 'fajr')).resolves.toBe(
    'created',
  );
});

test.each([
  ['spring, before midnight', '2026-03-29T21:59:00.000Z', '2026-03-29'],
  ['spring, after midnight', '2026-03-29T22:30:00.000Z', '2026-03-30'],
  ['autumn, early morning', '2026-10-25T00:30:00.000Z', '2026-10-25'],
  ['autumn, after midnight', '2026-10-25T23:00:00.000Z', '2026-10-26'],
])('local date is correct on a DST day (%s)', async (_label, now, today) => {
  const { tracking } = setup(now);
  expect(tracking.today()).toBe(today);
  await expect(tracking.markPrayed(today, 'isha')).resolves.toBe('created');
});

test('rejects invalid dates and prayers', async () => {
  const { tracking } = setup('2026-11-28T12:00:00.000Z');
  await expect(reason(tracking.markPrayed('2026-02-30', 'fajr'))).resolves.toBe(
    'invalidDate',
  );
  await expect(
    reason(tracking.markPrayed('2026-11-28', 'sunrise')),
  ).resolves.toBe('invalidPrayer');
  await expect(reason(tracking.undo('yesterday', 'fajr'))).resolves.toBe(
    'invalidDate',
  );
});
