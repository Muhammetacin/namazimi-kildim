import { createPrayerSchedule } from '../src/application/prayer-schedule';
import { activePeriod } from '../src/domain/active-period';
import { localDate } from '../src/domain/local-date';
import { TIME_EVENTS } from '../src/domain/prayer-times';
import { DEFAULT_SETTINGS } from '../src/domain/settings';
import { formatClockTime } from '../src/domain/time-format';

const schedule = createPrayerSchedule(DEFAULT_SETTINGS);
const tz = DEFAULT_SETTINGS.timeZone;
const day = schedule.day(localDate('2026-11-28'));
const at = (event: (typeof TIME_EVENTS)[number]) => day[event] as Date;
const shift = (date: Date, ms: number) => new Date(date.getTime() + ms);

test.each([
  ['fajr', 'fajr', 'sunrise'],
  ['dhuhr', 'dhuhr', 'asr'],
  ['asr', 'asr', 'maghrib'],
  ['maghrib', 'maghrib', 'isha'],
] as const)(
  '%s is active from its exact start until %s',
  (event, prayer, end) => {
    const active = schedule.active(at(event));
    expect(active).toMatchObject({
      kind: 'prayer',
      prayer,
      date: '2026-11-28',
    });
    expect(active.kind === 'prayer' && active.end).toEqual(at(end));
    // One millisecond before the start the previous period is still active.
    expect(schedule.active(shift(at(event), -1))).not.toMatchObject({ prayer });
  },
);

test('sunrise ends Fajr: no active prayer until Dhuhr', () => {
  const active = schedule.active(at('sunrise'));
  expect(active.kind).toBe('none');
  expect(active.kind === 'none' && active.since).toMatchObject({
    event: 'sunrise',
  });
  expect(active.next).toMatchObject({ event: 'dhuhr', date: '2026-11-28' });
  expect(active.remainingMs).toBe(
    at('dhuhr').getTime() - at('sunrise').getTime(),
  );
  expect(schedule.active(shift(at('dhuhr'), -1)).kind).toBe('none');
});

test('Isha lasts until the next Fajr and belongs to its own evening after midnight', () => {
  const nextFajr = schedule.day(localDate('2026-11-29')).fajr as Date;
  const afterMidnight = new Date('2026-11-28T23:30:00Z'); // 00:30 local on the 29th
  expect(schedule.today(afterMidnight)).toBe('2026-11-29');
  const active = schedule.active(afterMidnight);
  expect(active).toMatchObject({
    kind: 'prayer',
    prayer: 'isha',
    date: '2026-11-28',
  });
  expect(active.kind === 'prayer' && active.end).toEqual(nextFajr);
  expect(schedule.active(shift(nextFajr, -1))).toMatchObject({
    prayer: 'isha',
  });
  expect(schedule.active(nextFajr)).toMatchObject({
    prayer: 'fajr',
    date: '2026-11-29',
  });
});

test('the countdown counts down to the next event', () => {
  const now = shift(at('asr'), 90_000);
  const active = schedule.active(now);
  expect(active.next).toMatchObject({ event: 'maghrib' });
  expect(active.remainingMs).toBe(at('maghrib').getTime() - now.getTime());
});

describe('DST days in Belgium (fixed clock)', () => {
  test.each(['2026-03-29', '2026-10-25'])(
    '%s: times, periods and countdown are consistent',
    (date) => {
      const d = schedule.day(localDate(date));
      const previous = schedule.day(
        localDate(date === '2026-03-29' ? '2026-03-28' : '2026-10-24'),
      );
      // Wall-clock times shift by about an hour across the change.
      const delta =
        Number(formatClockTime(d.dhuhr as Date, tz, '24h').slice(0, 2)) -
        Number(formatClockTime(previous.dhuhr as Date, tz, '24h').slice(0, 2));
      expect(Math.abs(delta)).toBe(1);
      for (const event of TIME_EVENTS) {
        const start = d[event] as Date;
        const active = schedule.active(start);
        if (event === 'sunrise') expect(active.kind).toBe('none');
        else
          expect(active).toMatchObject({ kind: 'prayer', prayer: event, date });
        expect(active.remainingMs).toBeGreaterThan(0);
      }
    },
  );

  test('spring night: Isha before the change lasts until Fajr after it', () => {
    // 02:30 local does not exist on 29 March; 01:30 UTC is 03:30 CEST.
    const active = schedule.active(new Date('2026-03-29T01:30:00Z'));
    expect(active).toMatchObject({
      kind: 'prayer',
      prayer: 'isha',
      date: '2026-03-28',
    });
    expect(active.next).toMatchObject({ event: 'fajr', date: '2026-03-29' });
  });

  test('autumn night: the repeated hour stays in Isha', () => {
    // 02:30 local happens twice on 25 October (00:30 and 01:30 UTC).
    for (const iso of ['2026-10-25T00:30:00Z', '2026-10-25T01:30:00Z']) {
      expect(schedule.active(new Date(iso))).toMatchObject({
        prayer: 'isha',
        date: '2026-10-24',
      });
    }
  });
});

test('missing times (polar day) never crash and yield no false period', () => {
  const empty = {
    date: localDate('2026-06-21'),
    fajr: null,
    sunrise: null,
    dhuhr: null,
    asr: null,
    maghrib: null,
    isha: null,
  };
  expect(
    activePeriod(new Date('2026-06-21T12:00:00Z'), [empty, empty, empty]),
  ).toEqual({
    kind: 'none',
    since: null,
    next: null,
    remainingMs: null,
  });
});
