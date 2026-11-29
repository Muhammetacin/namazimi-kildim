import type { LocalDate } from './local-date';
import type { AsrSchool } from './settings';

/**
 * Diyanet method, reconstructed from official tables (NK-028,
 * docs/prayer-times-verification.md):
 *
 * - The sun's declination and the equation of time are taken once per day,
 *   at 0h UT of the local date, and used for every time of that day. This is
 *   what makes Diyanet's afternoon times differ from exact astronomy by a
 *   minute or two in spring and autumn.
 * - Temkin (minute adjustments): sunrise −7, Dhuhr +5, Asr +4, Maghrib +7;
 *   Isha 0 in Turkey, −3 abroad. Fajr 0.
 * - Fajr 18° and Isha 17° in Turkey. Abroad the angle follows the sun's
 *   maximum depression of the night D = 90° − |latitude + declination|:
 *   Fajr min(18°, ⅔·D − 0.25°), Isha min(16.5°, 0.644·D − 0.5°). In Belgium
 *   this seasonal rule is active from about mid-April to late August.
 * - Times are rounded to the nearest minute after the temkin.
 */
export const DIYANET_TEMKIN = {
  fajr: 0,
  sunrise: -7,
  dhuhr: 5,
  asr: 4,
  maghrib: 7,
  ishaTurkey: 0,
  ishaAbroad: -3,
} as const;

export const DIYANET_ABROAD_ANGLES = {
  fajr: { factor: 0.666, offset: -0.25, max: 18 },
  isha: { factor: 0.644, offset: -0.5, max: 16.5 },
} as const;

const RAD = Math.PI / 180;
const SUN_ALTITUDE = -0.833; // refraction and solar radius

/** Declination (°) and equation of time (min) at a Julian day (NOAA). */
export function solarPosition(julianDay: number): {
  declination: number;
  equationOfTime: number;
} {
  const t = (julianDay - 2451545) / 36525;
  const meanLongitude = (280.46646 + t * (36000.76983 + 0.0003032 * t)) % 360;
  const meanAnomaly = 357.52911 + t * (35999.05029 - 0.0001537 * t);
  const eccentricity = 0.016708634 - t * (0.000042037 + 1.267e-7 * t);
  const center =
    Math.sin(meanAnomaly * RAD) * (1.914602 - t * (0.004817 + 0.000014 * t)) +
    Math.sin(2 * meanAnomaly * RAD) * (0.019993 - 0.000101 * t) +
    Math.sin(3 * meanAnomaly * RAD) * 0.000289;
  const omega = (125.04 - 1934.136 * t) * RAD;
  const apparentLongitude =
    meanLongitude + center - 0.00569 - 0.00478 * Math.sin(omega);
  const meanObliquity =
    23 +
    (26 + (21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))) / 60) / 60;
  const obliquity = meanObliquity + 0.00256 * Math.cos(omega);
  const declination =
    Math.asin(Math.sin(obliquity * RAD) * Math.sin(apparentLongitude * RAD)) /
    RAD;
  const y = Math.tan((obliquity / 2) * RAD) ** 2;
  const l0 = meanLongitude * RAD;
  const m = meanAnomaly * RAD;
  const equationOfTime =
    (4 / RAD) *
    (y * Math.sin(2 * l0) -
      2 * eccentricity * Math.sin(m) +
      4 * eccentricity * y * Math.sin(m) * Math.cos(2 * l0) -
      0.5 * y * y * Math.sin(4 * l0) -
      1.25 * eccentricity * eccentricity * Math.sin(2 * m));
  return { declination, equationOfTime };
}

export type DiyanetInput = {
  latitude: number;
  longitude: number;
  countryCode?: string;
  asrSchool: AsrSchool;
};

export type DiyanetTimes = Record<
  'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha',
  Date | null
>;

function midnightUtc(date: LocalDate): number {
  const [year, month, day] = date.split('-').map(Number);
  return Date.UTC(year, month - 1, day);
}

/** Maximum depression of the sun below the horizon in the night (°). */
export function nightDepression(latitude: number, declination: number): number {
  return 90 - Math.abs(latitude + declination);
}

export function diyanetAngles(
  input: Pick<DiyanetInput, 'latitude' | 'countryCode'>,
  date: LocalDate,
): { fajr: number; isha: number } {
  if (input.countryCode === 'TR') return { fajr: 18, isha: 17 };
  const { declination } = solarPosition(
    midnightUtc(date) / 86400000 + 2440587.5,
  );
  const depression = nightDepression(input.latitude, declination);
  const angle = (rule: { factor: number; offset: number; max: number }) =>
    Math.min(rule.max, rule.factor * depression + rule.offset);
  return {
    fajr: angle(DIYANET_ABROAD_ANGLES.fajr),
    isha: angle(DIYANET_ABROAD_ANGLES.isha),
  };
}

export function calculateDiyanetTimes(
  input: DiyanetInput,
  date: LocalDate,
): DiyanetTimes {
  const midnight = midnightUtc(date);
  const { declination, equationOfTime } = solarPosition(
    midnight / 86400000 + 2440587.5,
  );
  const lat = input.latitude * RAD;
  const dec = declination * RAD;

  /** Minutes between transit and the sun reaching `altitude`; null if never. */
  const hourAngle = (altitude: number): number | null => {
    const cos =
      (Math.sin(altitude * RAD) - Math.sin(lat) * Math.sin(dec)) /
      (Math.cos(lat) * Math.cos(dec));
    return cos < -1 || cos > 1 ? null : (Math.acos(cos) / RAD) * 4;
  };
  const transit = 720 - 4 * input.longitude - equationOfTime;
  const at = (minutes: number | null, temkin: number) =>
    minutes === null
      ? null
      : new Date(midnight + Math.round(minutes + temkin) * 60000);
  const offset = (h: number | null, sign: 1 | -1) =>
    h === null ? null : transit + sign * h;

  const shadow = input.asrSchool === 'hanafi' ? 2 : 1;
  const asrAltitude =
    Math.atan(
      1 / (shadow + Math.tan(Math.abs(input.latitude - declination) * RAD)),
    ) / RAD;
  const angles = diyanetAngles(input, date);
  const sun = hourAngle(SUN_ALTITUDE);

  return {
    fajr: at(offset(hourAngle(-angles.fajr), -1), DIYANET_TEMKIN.fajr),
    sunrise: at(offset(sun, -1), DIYANET_TEMKIN.sunrise),
    dhuhr: at(transit, DIYANET_TEMKIN.dhuhr),
    asr: at(offset(hourAngle(asrAltitude), 1), DIYANET_TEMKIN.asr),
    maghrib: at(offset(sun, 1), DIYANET_TEMKIN.maghrib),
    isha: at(
      offset(hourAngle(-angles.isha), 1),
      input.countryCode === 'TR'
        ? DIYANET_TEMKIN.ishaTurkey
        : DIYANET_TEMKIN.ishaAbroad,
    ),
  };
}
