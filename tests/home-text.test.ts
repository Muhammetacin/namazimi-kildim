import { createI18n } from '../src/i18n';
import { createPrayerSchedule } from '../src/application/prayer-schedule';
import {
  activePrayerText,
  clockTime,
  kildimButtonState,
  nextPrayer,
} from '../src/components/home-text';
import { localDate, type LocalDate } from '../src/domain/local-date';
import type { DayPrayerTimes } from '../src/domain/prayer-times';
import { DEFAULT_SETTINGS, LANGUAGES } from '../src/domain/settings';
import {
  formatDialDate,
  formatDuration,
  formatLongDate,
  remainingMinutes,
} from '../src/i18n/format';
import { testI18n } from './support/i18n';

const t = testI18n.t;
const schedule = createPrayerSchedule(DEFAULT_SETTINGS);
const at = (iso: string) => schedule.active(new Date(iso));

const day = schedule.day(localDate('2026-11-28'));
const minutesBetween = (a: Date, b: Date) =>
  Math.ceil((b.getTime() - a.getTime()) / 60000);
const hm = (m: number) => `${Math.floor(m / 60)} sa ${m % 60} dk`;

test('active prayer: name and time until the period ends', () => {
  const now = new Date('2026-11-28T12:00:00Z'); // 13:00 in Brussels
  const left = hm(minutesBetween(now, day.asr as Date));
  expect(activePrayerText(t, schedule.active(now), 'tr')).toEqual({
    title: 'Öğle Namazı',
    detail: `Vaktin bitmesine ${left}`,
    detailParts: { before: 'Vaktin bitmesine ', duration: left, after: '' },
    accessibility: `Öğle Namazı, vaktin bitmesine ${left}`,
  });
});

test('after sunrise: until Öğle, with the time to the next prayer', () => {
  const now = new Date('2026-11-28T08:00:00Z'); // 09:00, after sunrise
  const text = activePrayerText(t, schedule.active(now), 'tr');
  expect(text?.title).toBe('Öğle vaktine kadar');
  expect(text?.detail).toBe(
    `Sıradaki vakte ${hm(minutesBetween(now, day.dhuhr as Date))}`,
  );
});

test('no times known: no text (the screen shows an empty state)', () => {
  expect(
    activePrayerText(
      t,
      { kind: 'none', since: null, next: null, remainingMs: null },
      'tr',
    ),
  ).toBeNull();
});

test('Kıldım button states', () => {
  const dhuhr = at('2026-11-28T12:00:00Z');
  expect(kildimButtonState(t, dhuhr, false)).toEqual({
    label: '✓ Kıldım',
    disabled: false,
  });
  expect(kildimButtonState(t, dhuhr, true)).toEqual({
    label: '✓ Elhamdülillah, kıldım',
    disabled: true,
    done: true,
  });
  expect(kildimButtonState(t, at('2026-11-28T08:00:00Z'), false)).toEqual({
    label: 'Henüz namaz vakti değil',
    disabled: true,
  });
});

test('durations round up to whole minutes', () => {
  expect(remainingMinutes(0)).toBe(0);
  expect(remainingMinutes(1)).toBe(1);
  expect(remainingMinutes(60_000)).toBe(1);
  expect(formatDuration(t, (60 + 41) * 60_000)).toBe('1 sa 41 dk');
  expect(formatDuration(t, 59_000)).toBe("1 dk'dan az");
  expect(formatDuration(t, 0)).toBe("1 dk'dan az");
  expect(formatDuration(t, 60_000)).toBe('1 dk');
  expect(formatDuration(t, 59 * 60_000)).toBe('59 dk');
  expect(formatDuration(t, 60 * 60_000)).toBe('1 sa');
  expect(formatDuration(t, 61 * 60_000)).toBe('1 sa 1 dk');
  expect(formatDuration(t, 8 * 60_000 - 30_000)).toBe('8 dk');
});

test('dates in Turkish, dial date in Turkish upper case', () => {
  expect(formatLongDate(t, localDate('2026-11-27'))).toBe('27 Kasım 2026');
  expect(formatDialDate(t, localDate('2026-11-27'), 'tr')).toBe(
    '27 KASIM · CUMA',
  );
  expect(formatDialDate(t, localDate('2026-11-27'), 'tr', true)).toBe(
    '27 KASIM',
  );
  expect(formatDialDate(t, localDate('2026-11-25'), 'tr')).toBe(
    '25 KASIM · ÇARŞAMBA',
  );
  expect(formatDialDate(t, localDate('2026-11-28'), 'tr')).toBe(
    '28 KASIM · CUMARTESİ',
  );
});

test('12/24-hour clock as in the prototype', () => {
  const evening = new Date('2026-11-28T17:30:00Z');
  expect(clockTime(evening, 'Europe/Brussels', '24h', 'tr')).toBe('18:30');
  expect(clockTime(evening, 'Europe/Brussels', '12h', 'tr')).toBe('6:30 PM');
});

describe('nextPrayer (NK-088)', () => {
  const at = (date: string, time: string) => new Date(`${date}T${time}:00Z`);
  const day = (date: LocalDate): DayPrayerTimes => ({
    date,
    fajr: at(date, '05:00'),
    sunrise: at(date, '07:00'),
    dhuhr: at(date, '11:30'),
    asr: at(date, '13:40'),
    maghrib: at(date, '15:50'),
    isha: at(date, '17:30'),
  });
  const today = localDate('2026-12-16');

  test('the next prayer start; Güneş is skipped', () => {
    expect(nextPrayer(day, today, at(today, '06:00'))).toEqual({
      prayer: 'dhuhr',
      at: at(today, '11:30'),
    });
  });

  test('after Yatsı: tomorrow’s Sabah', () => {
    expect(nextPrayer(day, today, at(today, '20:00'))).toEqual({
      prayer: 'fajr',
      at: at('2026-12-17', '05:00'),
    });
  });

  test('no known times: null', () => {
    const none = (date: LocalDate): DayPrayerTimes => ({
      date,
      fajr: null,
      sunrise: null,
      dhuhr: null,
      asr: null,
      maghrib: null,
      isha: null,
    });
    expect(nextPrayer(none, today, at(today, '06:00'))).toBeNull();
  });
});

test.each(LANGUAGES)(
  'under an hour only minutes, never "0 h", in %s (NK-102)',
  (language) => {
    const i18n = createI18n(language, () => undefined);
    const minutes = formatDuration(i18n.t, 8 * 60_000);
    expect(minutes).toContain('8');
    expect(minutes).not.toMatch(/\b0\b/);
    expect(formatDuration(i18n.t, 61 * 60_000)).toMatch(/1.*1/);
    expect(formatDuration(i18n.t, 30_000)).not.toMatch(/\{\{/);
  },
);
