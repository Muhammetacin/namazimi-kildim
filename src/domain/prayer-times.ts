import {
  CalculationMethod,
  CalculationParameters,
  Coordinates,
  HighLatitudeRule,
  Madhab,
  PrayerTimes,
} from 'adhan';
import { calculateDiyanetTimes } from './diyanet';
import type { LocalDate } from './local-date';
import type { PrayerId } from './prayer';
import type {
  AsrSchool,
  CalculationMethod as Method,
  HighLatitudeRule as LatitudeRule,
} from './settings';

/** Sunrise is not a prayer, but it ends Fajr and is returned separately. */
export const TIME_EVENTS = [
  'fajr',
  'sunrise',
  'dhuhr',
  'asr',
  'maghrib',
  'isha',
] as const;
export type TimeEvent = (typeof TIME_EVENTS)[number];

/**
 * UTC instants for one local date. `null` when a time does not exist at that
 * place and date (for example no sunrise during the polar day); callers must
 * handle it and never crash.
 */
export type DayPrayerTimes = { readonly date: LocalDate } & Readonly<
  Record<TimeEvent, Date | null>
>;

export type CalculationInput = {
  latitude: number;
  longitude: number;
  countryCode?: string;
  method: Method;
  asrSchool: AsrSchool;
  highLatitudeRule: LatitudeRule;
};

/**
 * `recommended` is the mildest rule (middle of the night, Adhan's default):
 * it only applies when the twilight angle is never reached. Adhan's own
 * recommendation (seventh of the night above 48°) also moves Fajr in spring
 * and autumn in Belgium, which contradicts the Diyanet tables.
 */
const HIGH_LATITUDE: Record<
  LatitudeRule,
  CalculationParameters['highLatitudeRule']
> = {
  recommended: HighLatitudeRule.MiddleOfTheNight,
  middleOfTheNight: HighLatitudeRule.MiddleOfTheNight,
  seventhOfTheNight: HighLatitudeRule.SeventhOfTheNight,
  twilightAngle: HighLatitudeRule.TwilightAngle,
};

function parameters(
  input: CalculationInput & { method: Exclude<Method, 'diyanet'> },
) {
  let params: CalculationParameters;
  switch (input.method) {
    case 'muslimWorldLeague':
      params = CalculationMethod.MuslimWorldLeague();
      break;
    case 'isna':
      params = CalculationMethod.NorthAmerica();
      break;
    case 'egypt':
      params = CalculationMethod.Egyptian();
      break;
    case 'karachi':
      params = CalculationMethod.Karachi();
      break;
  }
  params.madhab = input.asrSchool === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi;
  params.highLatitudeRule = HIGH_LATITUDE[input.highLatitudeRule];
  return params;
}

const valid = (date: Date) => (Number.isNaN(date.getTime()) ? null : date);

/**
 * Prayer times for a local calendar date at a place. Adhan only reads the
 * calendar components of the date, so the date is passed as local noon of the
 * JS engine with the place's year, month and day: the device time zone does
 * not influence the result.
 */
export function calculatePrayerTimes(
  input: CalculationInput,
  date: LocalDate,
): DayPrayerTimes {
  if (input.method === 'diyanet') {
    // Own implementation: Diyanet's astronomy differs from Adhan's.
    return { date, ...calculateDiyanetTimes(input, date) };
  }
  const [year, month, day] = date.split('-').map(Number);
  const coordinates = new Coordinates(input.latitude, input.longitude);
  const times = new PrayerTimes(
    coordinates,
    new Date(year, month - 1, day, 12),
    parameters({ ...input, method: input.method }),
  );
  return {
    date,
    fajr: valid(times.fajr),
    sunrise: valid(times.sunrise),
    dhuhr: valid(times.dhuhr),
    asr: valid(times.asr),
    maghrib: valid(times.maghrib),
    isha: valid(times.isha),
  };
}

export function isPrayerEvent(event: TimeEvent): event is PrayerId {
  return event !== 'sunrise';
}
