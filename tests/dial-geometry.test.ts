import { createPrayerSchedule } from '../src/application/prayer-schedule';
import {
  arcPath,
  DIAL,
  labelWidth,
  localMinutes,
  overlaps,
  placeLabels,
  pointAt,
  ticks,
  unwrap,
} from '../src/components/dial-geometry';
import { activeSpan } from '../src/components/PrayerDial';
import { addDays, localDate } from '../src/domain/local-date';
import { TIME_EVENTS } from '../src/domain/prayer-times';
import { DEFAULT_SETTINGS, type Settings } from '../src/domain/settings';
import tr from '../src/i18n/locales/tr.json';

test('midnight is at the top, 6:00 right, noon bottom, 18:00 left', () => {
  const close = (p: { x: number; y: number }, x: number, y: number) => {
    expect(p.x).toBeCloseTo(x, 6);
    expect(p.y).toBeCloseTo(y, 6);
  };
  close(pointAt(0, 110), 170, 43);
  close(pointAt(360, 110), 280, 153);
  close(pointAt(720, 110), 170, 263);
  close(pointAt(1080, 110), 60, 153);
});

test('arcs run clockwise and set the large-arc flag beyond 12 hours', () => {
  expect(arcPath(0, 360)).toBe('M170 43 A110 110 0 0 1 280 153');
  expect(arcPath(1106, 392 + 1440)).toContain(' 0 1 1 ');
  expect(arcPath(1106, 1300)).toContain(' 0 0 1 ');
  expect(unwrap(1106, 392)).toBe(1832);
  expect(unwrap(100, 200)).toBe(200);
});

test('60 ticks, every fifth major', () => {
  const all = ticks();
  expect(all).toHaveLength(60);
  expect(all.filter((t) => t.major)).toHaveLength(12);
});

test('local minutes use the location time zone', () => {
  expect(
    localMinutes(new Date('2026-11-28T11:35:30Z'), 'Europe/Brussels'),
  ).toBeCloseTo(755.5, 5);
  expect(
    localMinutes(new Date('2026-11-28T11:35:30Z'), 'Europe/Istanbul'),
  ).toBeCloseTo(875.5, 5);
});

const cities: Record<string, Settings> = {
  evergem: DEFAULT_SETTINGS,
  istanbul: {
    ...DEFAULT_SETTINGS,
    location: {
      name: 'İstanbul',
      latitude: 41.014,
      longitude: 28.95,
      countryCode: 'TR',
    },
    timeZone: 'Europe/Istanbul',
  },
  oslo: {
    ...DEFAULT_SETTINGS,
    method: 'muslimWorldLeague',
    location: {
      name: 'Oslo',
      latitude: 59.913,
      longitude: 10.752,
      countryCode: 'NO',
    },
    timeZone: 'Europe/Oslo',
  },
};

test.each(Object.keys(cities))(
  'labels never overlap and stay inside the dial for every day of the year (%s)',
  (city) => {
    const schedule = createPrayerSchedule(cities[city]);
    const tz = cities[city].timeZone;
    let date = localDate('2026-01-01');
    for (let i = 0; i < 365; i++, date = addDays(date, 1)) {
      const day = schedule.day(date);
      const placed = placeLabels(
        TIME_EVENTS.flatMap((event) =>
          day[event]
            ? [
                {
                  event,
                  minute: localMinutes(day[event] as Date, tz),
                  text: tr.prayers[event],
                },
              ]
            : [],
        ),
      );
      for (let a = 0; a < placed.length; a++) {
        const box = placed[a].box;
        expect(box.left).toBeGreaterThanOrEqual(0);
        expect(box.right).toBeLessThanOrEqual(DIAL.width);
        expect(box.top).toBeGreaterThanOrEqual(0);
        expect(box.bottom).toBeLessThanOrEqual(DIAL.height);
        for (let b = a + 1; b < placed.length; b++) {
          if (overlaps(box, placed[b].box)) {
            throw new Error(
              `${city} ${date}: ${placed[a].event}/${placed[b].event} overlap`,
            );
          }
        }
      }
    }
  },
);

test('label width estimate covers the longest Turkish label', () => {
  expect(labelWidth('İkindi')).toBeGreaterThan(30);
});

test('active span: prayer start to end; sunrise to Dhuhr in the gap; unwrapped over midnight', () => {
  const schedule = createPrayerSchedule(DEFAULT_SETTINGS);
  const tz = DEFAULT_SETTINGS.timeZone;
  const isha = schedule.active(new Date('2026-11-28T23:30:00Z'));
  const span = activeSpan(isha, tz);
  expect(span && span.end).toBeGreaterThan(1440);
  const gap = schedule.active(new Date('2026-11-28T08:30:00Z'));
  const gapSpan = activeSpan(gap, tz);
  const day = schedule.day(localDate('2026-11-28'));
  expect(gapSpan?.start).toBeCloseTo(localMinutes(day.sunrise as Date, tz), 5);
  expect(gapSpan?.end).toBeCloseTo(localMinutes(day.dhuhr as Date, tz), 5);
});

test('kerahat arc: 45 minutes clockwise on its own radius (NK-078)', () => {
  // 15:07 → 15:52 (the 45 minutes before Akşam) just outside the ring.
  const path = arcPath(907, 952, DIAL.ring + 7);
  const a = pointAt(907, DIAL.ring + 7);
  const b = pointAt(952, DIAL.ring + 7);
  expect(path).toBe(
    `M${Math.round(a.x * 100) / 100} ${Math.round(a.y * 100) / 100} A117 117 0 0 1 ${Math.round(b.x * 100) / 100} ${Math.round(b.y * 100) / 100}`,
  );
});
