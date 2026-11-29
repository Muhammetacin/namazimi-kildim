import { localDate, localDateOf } from './local-date';
import {
  calculatePrayerTimes,
  TIME_EVENTS,
  type CalculationInput,
} from './prayer-times';
import { foldForSearch } from './search-text';
import { formatClockTime } from './time-format';

/**
 * Deterministic checks of the engine features prayer times depend on: IANA
 * time zones and DST in Intl, Unicode normalization and Adhan. Jest proves
 * the expected values on Node; the hidden /diagnose screen runs the same checks
 * on Hermes in the native smoke tests (NK-023, NK-024).
 */
const evergem: CalculationInput = {
  latitude: 51.113,
  longitude: 3.71,
  countryCode: 'BE',
  method: 'diyanet',
  asrSchool: 'standard',
  highLatitudeRule: 'recommended',
};
const ankara: CalculationInput = {
  ...evergem,
  latitude: 39.92,
  longitude: 32.854,
  countryCode: 'TR',
};

function times(input: CalculationInput, date: string, timeZone: string) {
  const day = calculatePrayerTimes(input, localDate(date));
  return TIME_EVENTS.map((event) => {
    const at = day[event];
    return at ? formatClockTime(at, timeZone, '24h') : '--:--';
  }).join(' ');
}

export const SELF_TEST_CHECKS: readonly {
  name: string;
  actual: () => string;
  expected: string;
}[] = [
  {
    name: 'dst-spring',
    actual: () =>
      [
        formatClockTime(
          new Date('2026-03-29T00:59:00Z'),
          'Europe/Brussels',
          '24h',
        ),
        formatClockTime(
          new Date('2026-03-29T01:00:00Z'),
          'Europe/Brussels',
          '24h',
        ),
      ].join(' '),
    expected: '01:59 03:00',
  },
  {
    name: 'no-dst-turkey',
    actual: () =>
      formatClockTime(
        new Date('2026-07-01T09:00:00Z'),
        'Europe/Istanbul',
        '24h',
      ),
    expected: '12:00',
  },
  {
    name: 'local-date',
    actual: () =>
      localDateOf(new Date('2026-03-29T22:30:00Z'), 'Europe/Brussels'),
    expected: '2026-03-30',
  },
  {
    name: 'fold',
    actual: () => foldForSearch('İZMİR Şanlıurfa Liège'),
    expected: 'izmir sanliurfa liege',
  },
  {
    name: 'diyanet-evergem',
    actual: () => times(evergem, '2026-10-25', 'Europe/Brussels'),
    expected: '05:34 07:18 12:34 15:07 17:41 19:12',
  },
  {
    // Official Diyanet table for Ankara on 2026-11-29.
    name: 'diyanet-ankara',
    actual: () => times(ankara, '2026-11-29', 'Europe/Istanbul'),
    expected: '06:13 07:42 12:42 15:10 17:32 18:55',
  },
  {
    name: 'adhan-mwl-evergem',
    actual: () =>
      times(
        { ...evergem, method: 'muslimWorldLeague' },
        '2026-06-21',
        'Europe/Brussels',
      ),
    expected: '01:47 05:30 13:48 18:09 22:04 01:47',
  },
];

export type SelfTestResult = { ok: boolean; failed: string[] };

export function runSelfTest(): SelfTestResult {
  const failed = SELF_TEST_CHECKS.filter((check) => {
    try {
      return check.actual() !== check.expected;
    } catch {
      return true;
    }
  }).map((check) => check.name);
  return { ok: failed.length === 0, failed };
}
