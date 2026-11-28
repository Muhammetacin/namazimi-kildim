import { activePeriod, type ActivePeriod } from '../domain/active-period';
import { addDays, localDateOf, type LocalDate } from '../domain/local-date';
import {
  calculatePrayerTimes,
  type DayPrayerTimes,
} from '../domain/prayer-times';
import type { Settings } from '../domain/settings';

export type PrayerSchedule = {
  readonly timeZone: string;
  /** Local date of an instant in the location's time zone. */
  today(now: Date): LocalDate;
  day(date: LocalDate): DayPrayerTimes;
  active(now: Date): ActivePeriod;
};

/**
 * Prayer times for the current settings. A schedule is immutable: when the
 * location, time zone, method or Asr/high-latitude preference changes, the
 * caller creates a new schedule, so nothing stale is reused. DST needs no
 * special handling: times are UTC instants and the local date is derived
 * from the IANA time zone on every call.
 */
export function createPrayerSchedule(settings: Settings): PrayerSchedule {
  const input = {
    latitude: settings.location.latitude,
    longitude: settings.location.longitude,
    countryCode: settings.location.countryCode,
    method: settings.method,
    asrSchool: settings.asrSchool,
    highLatitudeRule: settings.highLatitudeRule,
  };
  const cache = new Map<LocalDate, DayPrayerTimes>();

  function day(date: LocalDate): DayPrayerTimes {
    let result = cache.get(date);
    if (!result) {
      result = calculatePrayerTimes(input, date);
      if (cache.size > 64) cache.clear();
      cache.set(date, result);
    }
    return result;
  }

  const today = (now: Date) => localDateOf(now, settings.timeZone);

  return {
    timeZone: settings.timeZone,
    today,
    day,
    active(now) {
      const date = today(now);
      return activePeriod(now, [
        day(addDays(date, -1)),
        day(date),
        day(addDays(date, 1)),
      ]);
    },
  };
}
