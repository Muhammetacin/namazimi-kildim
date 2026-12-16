import {
  datesOf,
  heatColor,
  heatTextColor,
  heatScale,
  leadingBlanks,
  periodLabel,
  periodOf,
  yearLayout,
  stepPeriod,
} from '../src/components/heatmap';
import { yearCellSize } from '../src/components/YearHeatmap';
import { localDate, weekdayIndex } from '../src/domain/local-date';
import { tokens } from '../src/theme/tokens';
import { testI18n } from './support/i18n';

const d = localDate;
const t = testI18n.t;

const HEAT_SCALE = heatScale(tokens.colors);
const c = tokens.colors;

describe('colour scale', () => {
  test('six steps from 0 to 5 in v1.3 colours', () => {
    expect(HEAT_SCALE).toEqual([
      '#E5DACA',
      '#D0DEC8',
      '#A7C6A3',
      '#78AC83',
      '#36835A',
      '#086347',
    ]);
    [0, 1, 2, 3, 4, 5].forEach((n) =>
      expect(heatColor(n, c)).toBe(HEAT_SCALE[n]),
    );
    expect(heatColor(-1, c)).toBe(HEAT_SCALE[0]);
    expect(heatColor(7, c)).toBe(HEAT_SCALE[5]);
  });
  test('day number is white on the two darkest cells', () => {
    expect([0, 1, 2, 3].map((n) => heatTextColor(n, c))).toEqual(
      Array(4).fill(tokens.colors.text),
    );
    expect([4, 5].map((n) => heatTextColor(n, c))).toEqual([
      tokens.colors.white,
      tokens.colors.white,
    ]);
  });
});

describe('week (NK-038)', () => {
  test('Monday–Sunday around any day, aligned to column 0', () => {
    for (const day of ['2026-11-23', '2026-11-26', '2026-11-29']) {
      const week = periodOf('week', d(day));
      expect(week.from).toBe('2026-11-23');
      expect(week.to).toBe('2026-11-29');
      expect(leadingBlanks(week)).toBe(0);
      expect(datesOf(week)).toHaveLength(7);
    }
  });
  test('labels within and across months', () => {
    expect(periodLabel(t, periodOf('week', d('2026-11-25')))).toBe(
      '23–29 Kasım',
    );
    expect(periodLabel(t, periodOf('week', d('2026-12-01')))).toBe(
      '30 Kasım – 6 Aralık',
    );
  });
});

describe('month (NK-039)', () => {
  test('first day lands in its weekday column for every weekday', () => {
    const seen = new Set<number>();
    for (let m = 1; m <= 12; m++) {
      const month = periodOf(
        'month',
        d(`2026-${String(m).padStart(2, '0')}-15`),
      );
      expect(leadingBlanks(month)).toBe(weekdayIndex(month.from));
      seen.add(leadingBlanks(month));
    }
    // 2026 has month starts on all seven weekdays.
    expect([...seen].sort()).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(leadingBlanks(periodOf('month', d('2026-06-01')))).toBe(0); // Monday
    expect(leadingBlanks(periodOf('month', d('2026-11-01')))).toBe(6); // Sunday
  });
  test('28, 29, 30 and 31 days', () => {
    expect(datesOf(periodOf('month', d('2026-02-10')))).toHaveLength(28);
    expect(datesOf(periodOf('month', d('2028-02-10')))).toHaveLength(29);
    expect(datesOf(periodOf('month', d('2026-11-10')))).toHaveLength(30);
    expect(datesOf(periodOf('month', d('2026-12-10')))).toHaveLength(31);
    expect(periodLabel(t, periodOf('month', d('2026-11-10')))).toBe(
      'Kasım 2026',
    );
  });
});

describe('year (NK-040)', () => {
  test('columns and month label positions', () => {
    const layout = yearLayout(2026); // 1 January 2026 is a Thursday
    expect(layout.leading).toBe(3);
    expect(layout.dates).toHaveLength(365);
    expect(layout.columns).toBe(53);
    expect(layout.monthColumns[0]).toBe(0);
    // 1 February: index 31 + 3 blanks = 34 → column 4.
    expect(layout.monthColumns[1]).toBe(4);
    // Every label sits in the column of its month's first day.
    layout.monthColumns.forEach((column, m) => {
      const index = layout.dates.indexOf(
        d(`2026-${String(m + 1).padStart(2, '0')}-01`),
      );
      expect(Math.floor((layout.leading + index) / 7)).toBe(column);
    });
  });
  test('leap year has 366 cells', () => {
    const layout = yearLayout(2028);
    expect(layout.dates).toHaveLength(366);
    expect(layout.dates).toContain('2028-02-29');
    expect(layout.leading).toBe(5); // 1 January 2028 is a Saturday
  });
});

describe('whole year without scrolling (2026-11-30)', () => {
  test('53 weeks fit a 360 pt phone and a laptop column', () => {
    for (const width of [328, 344, 608]) {
      const { step, gap, cell } = yearCellSize(width, 53);
      expect(step * 53 + 6).toBeLessThanOrEqual(width);
      expect(cell + gap).toBeCloseTo(step);
      expect(cell).toBeGreaterThan(4);
    }
  });
  test('cells never grow past 12 pt; small cells use a 1 pt gap', () => {
    expect(yearCellSize(2000, 53)).toEqual({ step: 14, gap: 2, cell: 12 });
    expect(yearCellSize(344, 53).gap).toBe(1);
  });
});

describe('previous and next period (2026-12-01)', () => {
  const d = (value: string) => localDate(value);
  test('weeks step by seven days across months and years', () => {
    const week = periodOf('week', d('2026-12-31'));
    expect(stepPeriod(week, 1)).toBe('2027-01-04');
    expect(stepPeriod(week, -1)).toBe('2026-12-21');
  });
  test('months wrap around the year; years step by one', () => {
    expect(stepPeriod(periodOf('month', d('2026-12-15')), 1)).toBe(
      '2027-01-01',
    );
    expect(stepPeriod(periodOf('month', d('2026-01-15')), -1)).toBe(
      '2025-12-01',
    );
    expect(stepPeriod(periodOf('year', d('2026-06-01')), -1)).toBe(
      '2025-01-01',
    );
  });
});
