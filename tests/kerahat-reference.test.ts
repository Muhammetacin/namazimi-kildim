import fs from 'node:fs';
import path from 'node:path';
import { KERAHAT_MINUTES, kerahatWindows } from '../src/domain/kerahat';
import { localDate } from '../src/domain/local-date';
import { calculatePrayerTimes } from '../src/domain/prayer-times';
import { formatClockTime } from '../src/domain/time-format';

/**
 * NK-077: the kerahat windows the app calculates, compared with the windows
 * that follow from the official Diyanet tables (sunrise + 45, Öğle − 45,
 * Akşam − 45) for every reference row. Same ±2 minute tolerance as NK-028.
 */
const TOLERANCE_MINUTES = 2;

type Row = { date: string; sunrise: string; dhuhr: string; maghrib: string };
type Fixture = {
  city: string;
  countryCode: string;
  timeZone: string;
  coordinates: { latitude: number; longitude: number };
  rows: Row[];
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

const season = (date: string) =>
  ['winter', 'spring', 'summer', 'autumn'][
    Math.floor((Number(date.slice(5, 7)) % 12) / 3)
  ];

test('references cover at least three cities in two countries and four seasons', () => {
  expect(new Set(fixtures.map((f) => f.city)).size).toBeGreaterThanOrEqual(3);
  expect(new Set(fixtures.map((f) => f.countryCode))).toEqual(
    expect.objectContaining(new Set(['BE', 'TR'])),
  );
  const seasons = new Set(
    fixtures.flatMap((f) => f.rows.map((r) => season(r.date))),
  );
  expect([...seasons].sort()).toEqual(['autumn', 'spring', 'summer', 'winter']);
});

describe.each(fixtures.map((f) => [f.city, f] as const))(
  'kerahat against Diyanet: %s',
  (_city, fixture) => {
    test('every window within ±2 minutes of the official times', () => {
      const off: string[] = [];
      for (const row of fixture.rows) {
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
        const expected = [
          [minutes(row.sunrise), minutes(row.sunrise) + KERAHAT_MINUTES],
          [minutes(row.dhuhr) - KERAHAT_MINUTES, minutes(row.dhuhr)],
          [minutes(row.maghrib) - KERAHAT_MINUTES, minutes(row.maghrib)],
        ];
        const windows = kerahatWindows(day);
        expect(windows).toHaveLength(3);
        windows.forEach((w, i) => {
          const actual = [w.start, w.end].map((d) =>
            minutes(formatClockTime(d, fixture.timeZone, '24h')),
          );
          if (
            actual.some(
              (m, j) => Math.abs(m - expected[i][j]) > TOLERANCE_MINUTES,
            )
          )
            off.push(`${row.date} ${w.kind}`);
        });
      }
      expect(off).toEqual([]);
    });
  },
);
