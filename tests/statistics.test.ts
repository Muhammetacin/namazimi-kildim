import { addDays, localDate, type LocalDate } from '../src/domain/local-date';
import { PRAYERS } from '../src/domain/prayer';
import type { PrayerRecord } from '../src/domain/prayer-record';
import {
  countByDate,
  currentStreak,
  longestStreak,
  periodRate,
  periodStats,
  prayerRates,
  prayersByDate,
} from '../src/domain/statistics';

const d = localDate;
const record = (
  date: string,
  prayer: (typeof PRAYERS)[number],
): PrayerRecord => ({
  date: d(date),
  prayer,
  recordedAt: `${date}T12:00:00.000Z`,
});
const full = (date: string) => PRAYERS.map((p) => record(date, p));

test('countByDate counts distinct prayers per day', () => {
  const counts = countByDate([
    ...full('2026-11-02'),
    record('2026-11-03', 'fajr'),
    record('2026-11-03', 'fajr'),
    record('2026-11-03', 'isha'),
  ]);
  expect(counts.get(d('2026-11-02'))).toBe(5);
  expect(counts.get(d('2026-11-03'))).toBe(2);
  expect(counts.has(d('2026-11-04'))).toBe(false);
});

test('empty period: zero, no "missed" figure', () => {
  const stats = periodStats(
    new Map(),
    d('2026-11-01'),
    d('2026-11-30'),
    d('2026-11-29'),
  );
  expect(stats).toEqual({ prayed: 0, completeDays: 0, elapsedDays: 29 });
  expect(Object.keys(stats)).not.toContain('missed');
});

test('full past week: 35 prayers, 7 complete days', () => {
  const counts = new Map<LocalDate, number>();
  for (let i = 0; i < 7; i++) counts.set(addDays(d('2026-11-16'), i), 5);
  expect(
    periodStats(counts, d('2026-11-16'), d('2026-11-22'), d('2026-11-29')),
  ).toEqual({
    prayed: 35,
    completeDays: 7,
    elapsedDays: 7,
  });
});

test('partial period: only five-of-five days are complete', () => {
  const counts = countByDate([
    ...full('2026-11-23'),
    record('2026-11-24', 'dhuhr'),
    ...full('2026-11-25').slice(0, 4),
  ]);
  expect(
    periodStats(counts, d('2026-11-23'), d('2026-11-29'), d('2026-11-29')),
  ).toEqual({
    prayed: 10,
    completeDays: 1,
    elapsedDays: 7,
  });
});

test('future days are excluded, even if data exists', () => {
  const counts = new Map<LocalDate, number>([
    [d('2026-11-25'), 5],
    [d('2026-11-27'), 5],
  ]);
  const stats = periodStats(
    counts,
    d('2026-11-23'),
    d('2026-11-29'),
    d('2026-11-26'),
  );
  expect(stats).toEqual({ prayed: 5, completeDays: 1, elapsedDays: 4 });
});

test('a whole year counts 365 or 366 days', () => {
  expect(
    periodStats(new Map(), d('2026-01-01'), d('2026-12-31'), d('2027-06-01'))
      .elapsedDays,
  ).toBe(365);
  expect(
    periodStats(new Map(), d('2028-01-01'), d('2028-12-31'), d('2029-01-01'))
      .elapsedDays,
  ).toBe(366);
});

test('counts above five are capped', () => {
  const counts = new Map<LocalDate, number>([[d('2026-11-23'), 9]]);
  expect(
    periodStats(counts, d('2026-11-23'), d('2026-11-23'), d('2026-11-23')),
  ).toMatchObject({
    prayed: 5,
    completeDays: 1,
  });
});

describe('streaks and per-prayer rates (NK-097)', () => {
  const counts = countByDate([
    ...full('2026-11-01'),
    ...full('2026-11-02'),
    record('2026-11-03', 'fajr'),
    ...full('2026-11-04'),
    ...full('2026-11-05'),
    ...full('2026-11-06'),
  ]);

  test('current streak runs back from today; unfinished today keeps it', () => {
    expect(currentStreak(counts, d('2026-11-06'))).toBe(3);
    expect(currentStreak(counts, d('2026-11-07'))).toBe(3);
    expect(currentStreak(counts, d('2026-11-08'))).toBe(0);
    expect(currentStreak(new Map(), d('2026-11-08'))).toBe(0);
  });

  test('current streak stops at its limit', () => {
    expect(currentStreak(counts, d('2026-11-06'), 2)).toBe(2);
  });

  test('longest streak inside a period, future days excluded', () => {
    expect(
      longestStreak(counts, d('2026-11-01'), d('2026-11-30'), d('2026-11-30')),
    ).toBe(3);
    expect(
      longestStreak(counts, d('2026-11-01'), d('2026-11-30'), d('2026-11-02')),
    ).toBe(2);
    expect(
      longestStreak(counts, d('2026-11-03'), d('2026-11-03'), d('2026-11-30')),
    ).toBe(0);
  });

  test('rates per prayer over the elapsed days', () => {
    const prayers = prayersByDate([
      record('2026-11-01', 'fajr'),
      record('2026-11-01', 'dhuhr'),
      record('2026-11-02', 'fajr'),
      record('2026-11-05', 'fajr'),
    ]);
    const rates = prayerRates(
      prayers,
      d('2026-11-01'),
      d('2026-11-30'),
      d('2026-11-04'),
    );
    expect(rates).toEqual({
      fajr: 0.5,
      dhuhr: 0.25,
      asr: 0,
      maghrib: 0,
      isha: 0,
    });
    expect(
      prayerRates(prayers, d('2026-12-01'), d('2026-12-31'), d('2026-11-30')),
    ).toBeNull();
  });

  test('period rate: recorded share of all possible prayers', () => {
    const stats = periodStats(
      counts,
      d('2026-11-01'),
      d('2026-11-30'),
      d('2026-11-06'),
    );
    expect(periodRate(stats)).toBeCloseTo(26 / 30);
    expect(
      periodRate(
        periodStats(counts, d('2026-12-01'), d('2026-12-31'), d('2026-11-30')),
      ),
    ).toBeNull();
  });
});
