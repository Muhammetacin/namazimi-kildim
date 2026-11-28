import { createPrayerSchedule } from '../src/application/prayer-schedule';
import { localDate } from '../src/domain/local-date';
import { DEFAULT_SETTINGS, type Settings } from '../src/domain/settings';
import { formatClockTime } from '../src/domain/time-format';

const date = localDate('2026-11-28');
const istanbul: Settings = {
  ...DEFAULT_SETTINGS,
  location: {
    name: 'İstanbul, Türkiye',
    latitude: 41.014,
    longitude: 28.95,
    countryCode: 'TR',
  },
  timeZone: 'Europe/Istanbul',
};

const dhuhrLocal = (settings: Settings) =>
  formatClockTime(
    createPrayerSchedule(settings).day(date).dhuhr as Date,
    settings.timeZone,
    '24h',
  );

test('times are calculated and shown in the location time zone', () => {
  expect(dhuhrLocal(DEFAULT_SETTINGS)).toBe('12:38');
  expect(dhuhrLocal(istanbul)).toMatch(/^12:/);
});

test('a preference change produces new times immediately', () => {
  const base = createPrayerSchedule(DEFAULT_SETTINGS).day(date);
  const hanafi = createPrayerSchedule({
    ...DEFAULT_SETTINGS,
    asrSchool: 'hanafi',
  }).day(date);
  const isna = createPrayerSchedule({
    ...DEFAULT_SETTINGS,
    method: 'isna',
  }).day(date);
  expect(hanafi.asr).not.toEqual(base.asr);
  expect(isna.fajr).not.toEqual(base.fajr);
});

test('travel: a new time zone changes the local date and the times', () => {
  const now = new Date('2026-11-28T22:30:00Z'); // 23:30 Brussels, 01:30 Istanbul
  expect(createPrayerSchedule(DEFAULT_SETTINGS).today(now)).toBe('2026-11-28');
  expect(createPrayerSchedule(istanbul).today(now)).toBe('2026-11-29');
  expect(createPrayerSchedule(istanbul).active(now)).toMatchObject({
    prayer: 'isha',
    date: '2026-11-28',
  });
});

test('Turkey has no DST: wall-clock Dhuhr stays near 12:00–13:15 all year', () => {
  const schedule = createPrayerSchedule(istanbul);
  for (const d of [
    '2026-01-15',
    '2026-03-29',
    '2026-07-01',
    '2026-10-25',
    '2026-12-21',
  ]) {
    const hour = formatClockTime(
      schedule.day(localDate(d)).dhuhr as Date,
      'Europe/Istanbul',
      '24h',
    );
    expect(hour >= '12:00' && hour <= '13:20').toBe(true);
  }
});

test('the schedule caches days but stays correct across many dates', () => {
  const schedule = createPrayerSchedule(DEFAULT_SETTINGS);
  const first = schedule.day(date);
  expect(schedule.day(date)).toBe(first);
  for (let i = 0; i < 100; i++)
    schedule.day(localDate(`2026-0${(i % 9) + 1}-1${i % 9}`));
  expect(schedule.day(date)).toEqual(first);
});
