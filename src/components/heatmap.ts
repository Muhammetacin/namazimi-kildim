import type { TFunction } from 'i18next';
import {
  addDays,
  daysInMonth,
  formatLocalDate,
  startOfWeek,
  weekdayIndex,
  type LocalDate,
} from '../domain/local-date';
import type { Palette } from '../theme/palette';

export type PeriodKind = 'week' | 'month' | 'year';

/** The six heat colours, light to dark, of a palette (NK-091). */
export function heatScale(c: Palette): readonly string[] {
  return [c.heat0, c.heat1, c.heat2, c.heat3, c.heat4, c.heat5];
}

export function heatColor(count: number, c: Palette): string {
  return heatScale(c)[Math.max(0, Math.min(5, Math.round(count)))];
}

/** Day numbers are white on the two darkest cells (v1.3: count > 3). */
export function heatTextColor(count: number, c: Palette): string {
  return count > 3 ? c.white : c.text;
}

export type Period = { kind: PeriodKind; from: LocalDate; to: LocalDate };

/** Week Monday–Sunday containing `today`; a calendar month; a calendar year. */
export function periodOf(kind: PeriodKind, anchor: LocalDate): Period {
  const [year, month] = anchor.split('-').map(Number);
  if (kind === 'week') {
    const from = startOfWeek(anchor);
    return { kind, from, to: addDays(from, 6) };
  }
  if (kind === 'month') {
    return {
      kind,
      from: formatLocalDate(year, month, 1),
      to: formatLocalDate(year, month, daysInMonth(year, month)),
    };
  }
  return {
    kind,
    from: formatLocalDate(year, 1, 1),
    to: formatLocalDate(year, 12, 31),
  };
}

export function datesOf(period: Period): LocalDate[] {
  const dates: LocalDate[] = [];
  for (let d = period.from; d <= period.to; d = addDays(d, 1)) dates.push(d);
  return dates;
}

/** Empty cells before the first date so it sits in its weekday column. */
export function leadingBlanks(period: Period): number {
  return weekdayIndex(period.from);
}

/** "23–29 Kasım", "30 Kasım – 6 Aralık", "Kasım 2026", "2026". */
export function periodLabel(t: TFunction, period: Period): string {
  const months = t('date.months', { returnObjects: true }) as string[];
  const [fy, fm, fd] = period.from.split('-').map(Number);
  const [, tm, td] = period.to.split('-').map(Number);
  if (period.kind === 'year') return String(fy);
  if (period.kind === 'month')
    return t('tracking.monthLabel', { month: months[fm - 1], year: fy });
  if (fm === tm)
    return t('tracking.weekSameMonth', {
      from: fd,
      to: td,
      month: months[fm - 1],
    });
  return t('tracking.weekTwoMonths', {
    from: fd,
    fromMonth: months[fm - 1],
    to: td,
    toMonth: months[tm - 1],
  });
}

/**
 * Year grid: 7 rows (Mon–Sun), one column per week. Cells are sized to the
 * width (YearHeatmap); these are the defaults before the first layout.
 */
export const YEAR_CELL = 9;
export const YEAR_GAP = 2;

export type YearLayout = {
  leading: number;
  dates: LocalDate[];
  columns: number;
  /** Column of the first day of each month (index 0 = January). */
  monthColumns: number[];
};

export function yearLayout(year: number): YearLayout {
  const period = periodOf('year', formatLocalDate(year, 1, 1));
  const dates = datesOf(period);
  const leading = leadingBlanks(period);
  const monthColumns = Array.from({ length: 12 }, (_, m) => {
    const index = dates.indexOf(formatLocalDate(year, m + 1, 1));
    return Math.floor((leading + index) / 7);
  });
  return {
    leading,
    dates,
    columns: Math.ceil((leading + dates.length) / 7),
    monthColumns,
  };
}

/**
 * Anchor of the period `delta` steps away (previous: -1, next: +1): a week,
 * a calendar month or a calendar year.
 */
export function stepPeriod(period: Period, delta: -1 | 1): LocalDate {
  const [year, month] = period.from.split('-').map(Number);
  if (period.kind === 'week') return addDays(period.from, 7 * delta);
  if (period.kind === 'year') return formatLocalDate(year + delta, 1, 1);
  const index = year * 12 + (month - 1) + delta;
  return formatLocalDate(Math.floor(index / 12), (index % 12) + 1, 1);
}
