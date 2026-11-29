import type { TFunction } from 'i18next';
import { weekdayIndex, type LocalDate } from '../domain/local-date';

/** Remaining minutes, rounded up so the countdown reaches 0 at the end. */
export function remainingMinutes(ms: number): number {
  return Math.max(0, Math.ceil(ms / 60000));
}

export function formatDuration(t: TFunction, ms: number): string {
  const total = remainingMinutes(ms);
  return t('duration.hoursMinutes', {
    hours: Math.floor(total / 60),
    minutes: total % 60,
  });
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
): string {
  const { day, month, weekday } = parts(t, date);
  return t('date.dial', { day, month, weekday }).toLocaleUpperCase(language);
}
