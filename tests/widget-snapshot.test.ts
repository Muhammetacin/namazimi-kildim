import { localDate } from '../src/domain/local-date';
import type { DayPrayerTimes } from '../src/domain/prayer-times';
import {
  buildWidgetSnapshot,
  startOfLocalDate,
  WIDGET_SNAPSHOT_VERSION,
} from '../src/domain/widget-snapshot';

test('local midnight in a time zone, also on DST days', () => {
  expect(
    new Date(
      startOfLocalDate(localDate('2026-12-16'), 'Europe/Brussels'),
    ).toISOString(),
  ).toBe('2026-12-15T23:00:00.000Z');
  expect(
    new Date(
      startOfLocalDate(localDate('2026-03-29'), 'Europe/Brussels'),
    ).toISOString(),
  ).toBe('2026-03-28T23:00:00.000Z');
  expect(
    new Date(
      startOfLocalDate(localDate('2026-03-30'), 'Europe/Brussels'),
    ).toISOString(),
  ).toBe('2026-03-29T22:00:00.000Z');
  expect(
    new Date(
      startOfLocalDate(localDate('2026-12-16'), 'Pacific/Kiritimati'),
    ).toISOString(),
  ).toBe('2026-12-15T10:00:00.000Z');
  expect(
    new Date(
      startOfLocalDate(localDate('2026-12-16'), 'America/Los_Angeles'),
    ).toISOString(),
  ).toBe('2026-12-16T08:00:00.000Z');
});

function day(date: string, missingIsha = false): DayPrayerTimes {
  const at = (time: string) => new Date(`${date}T${time}:00Z`);
  return {
    date: localDate(date),
    fajr: at('05:00'),
    sunrise: at('07:00'),
    dhuhr: at('11:30'),
    asr: at('13:40'),
    maghrib: at('15:50'),
    isha: missingIsha ? null : at('17:30'),
  };
}

test('two days of prayers, formatted, and today with its count (NK-093)', () => {
  const snapshot = buildWidgetSnapshot({
    today: localDate('2026-12-16'),
    timeZone: 'UTC',
    day: (date) => day(date, date === '2026-12-17'),
    recordedToday: 2,
    rtl: false,
    labels: {
      app: 'Namazımı Kıldım!',
      next: 'Sonraki',
      today: 'Bugün',
      open: 'Aç',
    },
    prayerName: (prayer) => prayer.toUpperCase(),
    formatTime: (instant) => instant.toISOString().slice(11, 16),
  });
  expect(snapshot.v).toBe(WIDGET_SNAPSHOT_VERSION);
  // Sunrise is not a prayer; a missing time is left out.
  expect(snapshot.prayers.map((p) => `${p.name} ${p.time}`)).toEqual([
    'FAJR 05:00',
    'DHUHR 11:30',
    'ASR 13:40',
    'MAGHRIB 15:50',
    'ISHA 17:30',
    'FAJR 05:00',
    'DHUHR 11:30',
    'ASR 13:40',
    'MAGHRIB 15:50',
  ]);
  expect(snapshot.days).toEqual([
    {
      start: Date.parse('2026-12-16T00:00:00Z'),
      end: Date.parse('2026-12-17T00:00:00Z'),
      recorded: 2,
    },
    {
      start: Date.parse('2026-12-17T00:00:00Z'),
      end: Date.parse('2026-12-18T00:00:00Z'),
      recorded: 0,
    },
  ]);
});
