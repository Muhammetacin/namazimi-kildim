import fs from 'node:fs';
import path from 'node:path';
import { localDate } from '../src/domain/local-date';
import {
  calculatePrayerTimes,
  TIME_EVENTS,
  type TimeEvent,
} from '../src/domain/prayer-times';
import { formatClockTime } from '../src/domain/time-format';

/** Tolerance agreed with the owner on 2026-11-28 (NK-028). */
const TOLERANCE_MINUTES = 2;

type Fixture = {
  city: string;
  countryCode: string;
  timeZone: string;
  url: string;
  retrieved: string;
  season: 'verified' | 'summer-unverified';
  coordinates: { latitude: number; longitude: number };
  rows: ({ date: string } & Record<TimeEvent, string>)[];
};

const dir = path.join(__dirname, 'fixtures', 'diyanet');
const fixtures: Fixture[] = fs
  .readdirSync(dir)
  .filter((file) => file.endsWith('.json'))
  .map((file) => JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8')));

const minutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

function deviations(fixture: Fixture) {
  return fixture.rows.flatMap((row) => {
    const day = calculatePrayerTimes(
      {
        ...fixture.coordinates,
        countryCode: fixture.countryCode,
        method: 'diyanet',
        asrSchool: 'standard',
        highLatitudeRule: 'recommended',
      },
      localDate(row.date),
    );
    return TIME_EVENTS.map((event) => {
      const at = day[event];
      const actual = at ? formatClockTime(at, fixture.timeZone, '24h') : null;
      let diff =
        actual === null ? Infinity : minutes(actual) - minutes(row[event]);
      if (diff > 720) diff -= 1440;
      if (diff < -720) diff += 1440;
      return { date: row.date, event, expected: row[event], actual, diff };
    });
  });
}

test('every fixture documents its official source', () => {
  expect(fixtures.length).toBeGreaterThanOrEqual(3);
  for (const f of fixtures) {
    expect(f.url).toMatch(/^https:\/\/namazvakitleri\.diyanet\.gov\.tr\//);
    expect(f.retrieved).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(f.rows.length).toBeGreaterThan(0);
  }
  const countries = new Set(fixtures.map((f) => f.countryCode));
  expect(countries).toContain('BE');
  expect(countries).toContain('TR');
});

describe.each(
  fixtures
    .filter((f) => f.season === 'verified')
    .map((f) => [f.city, f] as const),
)('Diyanet reference: %s', (_city, fixture) => {
  test(`all times within ±${TOLERANCE_MINUTES} min`, () => {
    const outside = deviations(fixture).filter(
      (d) => Math.abs(d.diff) > TOLERANCE_MINUTES,
    );
    expect(outside).toEqual([]);
  });
});

describe('summer at Belgian latitude (documented gap)', () => {
  const summer = fixtures.filter((f) => f.season === 'summer-unverified');

  test('Sunrise, Dhuhr, Asr and Maghrib still match within tolerance', () => {
    for (const f of summer) {
      const outside = deviations(f).filter(
        (d) =>
          d.event !== 'fajr' &&
          d.event !== 'isha' &&
          Math.abs(d.diff) > TOLERANCE_MINUTES,
      );
      expect(outside).toEqual([]);
    }
  });

  // Diyanet applies an unpublished seasonal rule to Fajr and Isha here. When
  // the calibration reproduces it, this test starts failing: then mark the
  // fixtures as verified and update docs/prayer-times-verification.md.
  test.failing('Fajr and Isha match Diyanet within tolerance', () => {
    for (const f of summer) {
      expect(
        deviations(f).filter((d) => Math.abs(d.diff) > TOLERANCE_MINUTES),
      ).toEqual([]);
    }
  });
});
