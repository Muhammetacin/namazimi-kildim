import type { TFunction } from 'i18next';
import type { ActivePeriod } from '../domain/active-period';
import { addDays, type LocalDate } from '../domain/local-date';
import { PRAYERS, type PrayerId } from '../domain/prayer';
import type { DayPrayerTimes } from '../domain/prayer-times';
import type { TimeFormat } from '../domain/settings';
import { formatClockTime } from '../domain/time-format';
import { formatDuration } from '../i18n/format';

export type ActivePrayerText = {
  title: string;
  detail: string;
  /** The detail around its duration, so the duration can stand out (NK-102). */
  detailParts: { before: string; duration: string; after: string };
  /** Text equivalent of the dial for screen readers. */
  accessibility: string;
};

const MARK = '\u0000';

function lowerFirst(text: string, language: string) {
  return text.charAt(0).toLocaleLowerCase(language) + text.slice(1);
}

/**
 * "Öğle Namazı / Vaktin bitmesine 1 sa 41 dk" while a prayer is active;
 * "Öğle vaktine kadar / Sıradaki vakte …" between sunrise and Dhuhr.
 * Null when no times are known (polar day or night).
 */
export function activePrayerText(
  t: TFunction,
  period: ActivePeriod,
  language: string,
): ActivePrayerText | null {
  if (period.remainingMs === null || !period.next) return null;
  const duration = formatDuration(t, period.remainingMs);
  let title: string;
  let key: 'home.remaining' | 'home.untilNext';
  if (period.kind === 'prayer') {
    title = t('home.activeTitle', { prayer: t(`prayers.${period.prayer}`) });
    key = 'home.remaining';
  } else {
    title = t('home.untilNextPrayer', {
      prayer: t(`prayers.${period.next.event}`),
    });
    key = 'home.untilNext';
  }
  const detail = t(key, { duration });
  const [before, after = ''] = t(key, { duration: MARK }).split(MARK);
  return {
    title,
    detail,
    detailParts: { before, duration, after },
    accessibility: t('home.dialLabel', {
      title,
      detail: lowerFirst(detail, language),
    }),
  };
}

/** `done`: shown as a success, not as a greyed-out button (NK-103). */
export type KildimState = { label: string; disabled: boolean; done?: boolean };

export function kildimButtonState(
  t: TFunction,
  period: ActivePeriod,
  recorded: boolean,
): KildimState {
  if (period.kind !== 'prayer')
    return { label: t('home.notYet'), disabled: true };
  if (recorded) return { label: t('home.marked'), disabled: true, done: true };
  return { label: t('home.markPrayed'), disabled: false };
}

/**
 * 12-hour times follow the v1.3 prototype ("6:30 PM") in Turkish; other
 * languages use their own conventions.
 */
export function clockTime(
  instant: Date,
  timeZone: string,
  timeFormat: TimeFormat,
  language: string,
): string {
  const locale = timeFormat === '12h' && language === 'tr' ? 'en-US' : language;
  return formatClockTime(instant, timeZone, timeFormat, locale);
}

/**
 * The next prayer to start after `now` (NK-088): Güneş is skipped, and after
 * Yatsı it is tomorrow's Sabah. Null when no time is known (polar regions).
 */
export function nextPrayer(
  day: (date: LocalDate) => DayPrayerTimes,
  today: LocalDate,
  now: Date,
): { prayer: PrayerId; at: Date } | null {
  for (const date of [today, addDays(today, 1), addDays(today, 2)]) {
    const times = day(date);
    for (const prayer of PRAYERS) {
      const at = times[prayer];
      if (at && at.getTime() > now.getTime()) return { prayer, at };
    }
  }
  return null;
}
