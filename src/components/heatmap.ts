import type { TFunction } from 'i18next';
import {
  addDays,
  daysInMonth,
  formatLocalDate,
  startOfWeek,
  weekdayIndex,
  type LocalDate,
} from '../domain/local-date';
import { tokens } from '../theme/tokens';

export type PeriodKind = 'week' | 'month' | 'year';

const c = tokens.colors;
export const HEAT_SCALE = [
  c.heat0,
  c.heat1,
  c.heat2,
  c.heat3,
  c.heat4,
  c.heat5,
] as const;

export function heatColor(count: number): string {
  return HEAT_SCALE[Math.max(0, Math.min(5, Math.round(count)))];
}

/** Day numbers are white on the two darkest cells (v1.3: count > 3). */
export function heatTextColor(count: number): string {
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

/** Year grid: 7 rows (Mon–Sun), one column per week, 9 pt cells, 2 pt gap. */
export const YEAR_CELL = 9;
export const YEAR_GAP = 2;
export const YEAR_STEP = YEAR_CELL + YEAR_GAP;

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

/** Horizontal offset that brings `date`'s month into view (v1.3). */
export function yearScrollOffset(layout: YearLayout, date: LocalDate): number {
  const month = Number(date.split('-')[1]);
  return Math.max(0, layout.monthColumns[month - 1] * YEAR_STEP - YEAR_STEP);
}
