import {
  datesOf,
  heatColor,
  heatTextColor,
  HEAT_SCALE,
  leadingBlanks,
  periodLabel,
  periodOf,
  YEAR_STEP,
  yearLayout,
  yearScrollOffset,
} from '../src/components/heatmap';
import { scrollX } from '../src/components/YearHeatmap';
import { localDate, weekdayIndex } from '../src/domain/local-date';
import { tokens } from '../src/theme/tokens';
import { testI18n } from './support/i18n';

const d = localDate;
const t = testI18n.t;

describe('colour scale', () => {
  test('six steps from 0 to 5 in v1.3 colours', () => {
    expect(HEAT_SCALE).toEqual([
      '#E5DACA',
      '#D0DEC8',
      '#A7C6A3',
      '#78AC83',
      '#39875D',
      '#086347',
    ]);
    [0, 1, 2, 3, 4, 5].forEach((n) => expect(heatColor(n)).toBe(HEAT_SCALE[n]));
    expect(heatColor(-1)).toBe(HEAT_SCALE[0]);
    expect(heatColor(7)).toBe(HEAT_SCALE[5]);
  });
  test('day number is white on the two darkest cells', () => {
    expect([0, 1, 2, 3].map(heatTextColor)).toEqual(
      Array(4).fill(tokens.colors.text),
    );
    expect([4, 5].map(heatTextColor)).toEqual([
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
  test('opens scrolled to the current month', () => {
    const layout = yearLayout(2026);
    expect(yearScrollOffset(layout, d('2026-01-20'))).toBe(0);
    expect(yearScrollOffset(layout, d('2026-11-29'))).toBe(
      (layout.monthColumns[10] - 1) * YEAR_STEP,
    );
  });
});

describe('year scroll position in both directions', () => {
  // content 589, viewport 300 → at most 289 can be scrolled.
  test('LTR: from the left, clamped', () => {
    expect(scrollX(110, 589, 300, false, false)).toBe(110);
    expect(scrollX(500, 589, 300, false, true)).toBe(289);
  });
  test('RTL native: counted from the physical left edge', () => {
    expect(scrollX(0, 589, 300, true, false)).toBe(289);
    expect(scrollX(110, 589, 300, true, false)).toBe(179);
    expect(scrollX(500, 589, 300, true, false)).toBe(0);
  });
  test('RTL web: negative scrollLeft from the right edge', () => {
    expect(scrollX(110, 589, 300, true, true)).toBe(-110);
  });
});
