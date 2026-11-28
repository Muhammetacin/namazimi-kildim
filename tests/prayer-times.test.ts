import { localDate } from '../src/domain/local-date';
import {
  calculatePrayerTimes,
  TIME_EVENTS,
  type CalculationInput,
} from '../src/domain/prayer-times';
import {
  CALCULATION_METHODS,
  HIGH_LATITUDE_RULES,
} from '../src/domain/settings';
import { formatClockTime } from '../src/domain/time-format';

const evergem: CalculationInput = {
  latitude: 51.113,
  longitude: 3.71,
  countryCode: 'BE',
  method: 'diyanet',
  asrSchool: 'standard',
  highLatitudeRule: 'recommended',
};
const tromso = {
  ...evergem,
  latitude: 69.649,
  longitude: 18.955,
  countryCode: 'NO',
};

const local = (
  input: CalculationInput,
  date: string,
  timeZone = 'Europe/Brussels',
) => {
  const day = calculatePrayerTimes(input, localDate(date));
  return Object.fromEntries(
    TIME_EVENTS.map((e) => [
      e,
      day[e] ? formatClockTime(day[e] as Date, timeZone, '24h') : null,
    ]),
  );
};

test('known place and date: UTC instants and local times agree', () => {
  const day = calculatePrayerTimes(evergem, localDate('2026-11-28'));
  // 28 November: Belgium is UTC+1.
  expect(day.dhuhr?.toISOString()).toBe('2026-11-28T11:38:00.000Z');
  expect(local(evergem, '2026-11-28').dhuhr).toBe('12:38');
  for (const event of TIME_EVENTS) {
    expect(day[event]?.getUTCSeconds()).toBe(0);
  }
});

test('sunrise is returned separately and lies between Fajr and Dhuhr', () => {
  const day = calculatePrayerTimes(evergem, localDate('2026-11-28'));
  const order = TIME_EVENTS.map((e) => (day[e] as Date).getTime());
  expect([...order].sort((a, b) => a - b)).toEqual(order);
  expect(day.sunrise).not.toBeNull();
});

test.each(['UTC', 'America/Los_Angeles', 'Asia/Tokyo', 'Pacific/Kiritimati'])(
  'the device time zone (%s) does not change the result',
  (deviceZone) => {
    const original = process.env.TZ;
    const reference = calculatePrayerTimes(evergem, localDate('2026-03-29'));
    process.env.TZ = deviceZone;
    try {
      expect(calculatePrayerTimes(evergem, localDate('2026-03-29'))).toEqual(
        reference,
      );
    } finally {
      process.env.TZ = original;
    }
  },
);

test('every calculation method gives different Fajr/Isha', () => {
  const results = CALCULATION_METHODS.map((method) => {
    const t = local({ ...evergem, method }, '2026-11-28');
    return `${t.fajr} ${t.isha}`;
  });
  expect(new Set(results).size).toBe(CALCULATION_METHODS.length);
});

test('Hanafi Asr (asr-i sani) is later than Standard Asr (asr-i evvel)', () => {
  const standard = calculatePrayerTimes(evergem, localDate('2026-11-28'))
    .asr as Date;
  const hanafi = calculatePrayerTimes(
    { ...evergem, asrSchool: 'hanafi' },
    localDate('2026-11-28'),
  ).asr as Date;
  const minutes = (hanafi.getTime() - standard.getTime()) / 60000;
  expect(minutes).toBeGreaterThan(30);
  expect(minutes).toBeLessThan(60);
});

test('Diyanet uses a separate Isha adjustment in Turkey', () => {
  const abroad = calculatePrayerTimes(evergem, localDate('2026-11-28'))
    .isha as Date;
  const turkey = calculatePrayerTimes(
    { ...evergem, countryCode: 'TR' },
    localDate('2026-11-28'),
  ).isha as Date;
  expect((turkey.getTime() - abroad.getTime()) / 60000).toBe(6);
});

describe('high latitudes (Tromsø)', () => {
  test('when twilight never ends, the selected rule decides Fajr and Isha', () => {
    // Late April: the sun sets but does not reach 18° below the horizon.
    const results = HIGH_LATITUDE_RULES.map((highLatitudeRule) =>
      local({ ...tromso, highLatitudeRule }, '2026-04-25', 'Europe/Oslo'),
    );
    for (const r of results) {
      expect(r.fajr).not.toBeNull();
      expect(r.isha).not.toBeNull();
    }
    const middle = results[HIGH_LATITUDE_RULES.indexOf('middleOfTheNight')];
    const seventh = results[HIGH_LATITUDE_RULES.indexOf('seventhOfTheNight')];
    expect(middle.isha).not.toBe(seventh.isha);
  });

  test('midnight sun: no sunrise or sunset, and no crash', () => {
    const t = local(tromso, '2026-06-21', 'Europe/Oslo');
    expect(t.sunrise).toBeNull();
    expect(t.maghrib).toBeNull();
    expect(t.dhuhr).not.toBeNull();
  });

  test('polar night: no sunrise, and no crash', () => {
    const t = local(tromso, '2026-12-21', 'Europe/Oslo');
    expect(t.sunrise).toBeNull();
    expect(t.dhuhr).not.toBeNull();
  });

  test('Belgium in June: Isha comes from the high-latitude rule, not 17°', () => {
    // Around the solstice the sun stays above -16° at 51°N all night.
    const rules = HIGH_LATITUDE_RULES.map(
      (highLatitudeRule) =>
        local({ ...evergem, highLatitudeRule }, '2026-06-21').isha,
    );
    expect(rules.every((isha) => isha !== null)).toBe(true);
    expect(new Set(rules).size).toBeGreaterThan(1);
  });
});
