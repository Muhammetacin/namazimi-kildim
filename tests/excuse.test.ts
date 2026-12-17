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
  test('on until turned off; off ends the excuse before today', () => {
    const on = startExcuse([], d('2026-11-10'), null);
    expect(on).toEqual([{ from: '2026-11-10', to: null }]);
    expect(activeExcuse(on, d('2026-11-20'))).not.toBeNull();
    const off = endExcuse(on, d('2026-11-14'));
    expect(off).toEqual([{ from: '2026-11-10', to: '2026-11-13' }]);
    expect(isExcused(off, d('2026-11-13'))).toBe(true);
    expect(isExcused(off, d('2026-11-14'))).toBe(false);
    expect(isExcused(off, d('2026-11-15'))).toBe(false);
    expect(activeExcuse(off, d('2026-11-15'))).toBeNull();
  });

  test('turning off on the first day removes the excuse completely', () => {
    // Bug 3.11.1: off kept a period ending today, so the toggle stayed on.
    // Bug 3.11.2: today then stayed excused (dashed outline).
    for (const days of [null, 1, 7]) {
      const on = startExcuse([], d('2026-11-10'), days);
      expect(activeExcuse(on, d('2026-11-10'))).not.toBeNull();
      const off = endExcuse(on, d('2026-11-10'));
      expect(activeExcuse(off, d('2026-11-10'))).toBeNull();
      expect(off).toEqual([]);
      expect(isExcused(off, d('2026-11-10'))).toBe(false);
    }
  });

  test('on, off and on again the same day: one period, on again', () => {
    const today = d('2026-11-14');
    const first = endExcuse(startExcuse([], d('2026-11-10'), null), today);
    const again = startExcuse(first, today, null);
    expect(again).toEqual([
      { from: '2026-11-10', to: '2026-11-13' },
      { from: '2026-11-14', to: null },
    ]);
    expect(activeExcuse(again, today)).not.toBeNull();
    const sameDay = startExcuse(
      endExcuse(startExcuse([], today, 3), today),
      today,
      null,
    );
    expect(sameDay).toEqual([{ from: '2026-11-14', to: null }]);
  });

  test('turned off survives saving and loading settings', () => {
    const off = endExcuse(
      startExcuse([], d('2026-11-10'), null),
      d('2026-11-12'),
    );
    const loaded = decodeExcusePeriods(JSON.parse(JSON.stringify(off)));
    expect(loaded).toEqual(off);
    expect(activeExcuse(loaded, d('2026-11-12'))).toBeNull();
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
