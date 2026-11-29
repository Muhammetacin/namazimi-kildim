import { createPrayerSchedule } from '../src/application/prayer-schedule';
import {
  activePrayerText,
  clockTime,
  kildimButtonState,
} from '../src/components/home-text';
import { DEFAULT_SETTINGS } from '../src/domain/settings';
import {
  formatDialDate,
  formatDuration,
  formatLongDate,
  remainingMinutes,
} from '../src/i18n/format';
import { localDate } from '../src/domain/local-date';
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
  expect(formatDuration(t, 59_000)).toBe('0 sa 1 dk');
});

test('dates in Turkish, dial date in Turkish upper case', () => {
  expect(formatLongDate(t, localDate('2026-11-27'))).toBe('27 Kasım 2026');
  expect(formatDialDate(t, localDate('2026-11-27'), 'tr')).toBe(
    '27 KASIM · CUMA',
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
