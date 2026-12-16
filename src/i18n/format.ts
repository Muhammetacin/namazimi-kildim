import type { TFunction } from 'i18next';
import { weekdayIndex, type LocalDate } from '../domain/local-date';

/** Remaining minutes, rounded up so the countdown reaches 0 at the end. */
export function remainingMinutes(ms: number): number {
  return Math.max(0, Math.ceil(ms / 60000));
}

/**
 * "1 sa 41 dk", "2 sa", "8 dk"; under a minute "1 dk'dan az" (NK-102).
 */
export function formatDuration(t: TFunction, ms: number): string {
  if (ms < 60_000) return t('duration.underMinute');
  const total = remainingMinutes(ms);
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  if (hours === 0) return t('duration.minutes', { minutes });
  if (minutes === 0) return t('duration.hours', { hours });
  return t('duration.hoursMinutes', { hours, minutes });
}

function parts(t: TFunction, date: LocalDate) {
  const [year, month, day] = date.split('-').map(Number);
  const months = t('date.months', { returnObjects: true }) as string[];
  const weekdays = t('date.weekdays', { returnObjects: true }) as string[];
  return {
    year,
    day,
    month: months[month - 1],
    weekday: weekdays[weekdayIndex(date)],
  };
}

/** "28 Kasım 2026" */
export function formatLongDate(t: TFunction, date: LocalDate): string {
  const { day, month, year } = parts(t, date);
  return t('date.long', { day, month, year });
}

export function formatWeekday(t: TFunction, date: LocalDate): string {
  return parts(t, date).weekday;
}

/** "28 KASIM · CUMARTESİ" for the dial centre (locale-aware upper case). */
export function formatDialDate(
  t: TFunction,
  date: LocalDate,
  language: string,
  /** Without the weekday, for a small dial (NK-108). */
  short = false,
): string {
  const { day, month, weekday } = parts(t, date);
  return t(short ? 'date.dialShort' : 'date.dial', {
    day,
    month,
    weekday,
  }).toLocaleUpperCase(language);
}
