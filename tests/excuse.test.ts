import {
  activeExcuse,
  decodeExcusePeriods,
  endExcuse,
  isExcused,
  startExcuse,
  type ExcusePeriod,
} from '../src/domain/excuse';
import { localDate } from '../src/domain/local-date';
import { PRAYERS } from '../src/domain/prayer';
import { decodeSettings, DEFAULT_SETTINGS } from '../src/domain/settings';
import {
  currentStreak,
  longestStreak,
  periodStats,
  prayerRates,
} from '../src/domain/statistics';

const d = localDate;

describe('excuse periods (NK-111)', () => {
  test('on until turned off; off keeps today excused', () => {
    const on = startExcuse([], d('2026-11-10'), null);
    expect(on).toEqual([{ from: '2026-11-10', to: null }]);
    expect(activeExcuse(on, d('2026-11-20'))).not.toBeNull();
    const off = endExcuse(on, d('2026-11-14'));
    expect(off).toEqual([{ from: '2026-11-10', to: '2026-11-14' }]);
    expect(isExcused(off, d('2026-11-14'))).toBe(true);
    expect(isExcused(off, d('2026-11-15'))).toBe(false);
    expect(activeExcuse(off, d('2026-11-15'))).toBeNull();
  });

  test('a number of days includes today and then ends by itself', () => {
    const on = startExcuse([], d('2026-11-10'), 7);
    expect(on).toEqual([{ from: '2026-11-10', to: '2026-11-16' }]);
    expect(isExcused(on, d('2026-11-16'))).toBe(true);
    expect(activeExcuse(on, d('2026-11-17'))).toBeNull();
  });

  test('settings keep valid periods only; old settings have none', () => {
    expect(DEFAULT_SETTINGS.excuse).toEqual([]);
    const { excuse: _excuse, ...older } = DEFAULT_SETTINGS;
    void _excuse;
    expect(decodeSettings(older).value.excuse).toEqual([]);
    expect(
      decodeExcusePeriods([
        { from: '2026-11-10', to: null },
        { from: '2026-11-10', to: '2026-11-09' },
        { from: 'x', to: null },
        'nonsense',
      ]),
    ).toEqual([{ from: '2026-11-10', to: null }]);
  });
});

describe('statistics with excused days (NK-111)', () => {
  const full = (dates: string[]) =>
    new Map(dates.map((date) => [d(date), PRAYERS.length]));
  const periods: ExcusePeriod[] = [
    { from: d('2026-11-05'), to: d('2026-11-08') },
  ];
  const excused = (date: string) => isExcused(periods, d(date));

  test('excused days neither break nor extend the streak', () => {
    const counts = full([
      '2026-11-03',
      '2026-11-04',
      '2026-11-09',
      '2026-11-10',
    ]);
    expect(currentStreak(counts, d('2026-11-10'), 400, excused)).toBe(4);
    expect(currentStreak(counts, d('2026-11-10'))).toBe(2);
    expect(
      longestStreak(
        counts,
        d('2026-11-01'),
        d('2026-11-30'),
        d('2026-11-10'),
        excused,
      ),
    ).toBe(4);
    // During the excuse, the streak before it is kept.
    expect(currentStreak(counts, d('2026-11-06'), 400, excused)).toBe(2);
  });

  test('excused days are left out of counts and shares', () => {
    const counts = full(['2026-11-03', '2026-11-04']);
    const stats = periodStats(
      counts,
      d('2026-11-01'),
      d('2026-11-30'),
      d('2026-11-10'),
      excused,
    );
    expect(stats).toEqual({ prayed: 10, completeDays: 2, elapsedDays: 6 });
    const rates = prayerRates(
      new Map([
        [d('2026-11-03'), new Set(PRAYERS)],
        [d('2026-11-04'), new Set(PRAYERS)],
      ]),
      d('2026-11-01'),
      d('2026-11-30'),
      d('2026-11-10'),
      excused,
    );
    expect(rates?.fajr).toBeCloseTo(2 / 6);
  });
});
