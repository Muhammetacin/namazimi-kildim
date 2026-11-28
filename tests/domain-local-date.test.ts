import {
  addDays,
  isValidTimeZone,
  localDate,
  localDateOf,
  parseLocalDate,
  startOfWeek,
  weekdayIndex,
} from '../src/domain/local-date';
import { PRAYERS, isPrayerId } from '../src/domain/prayer';
import { decodePrayerRecord } from '../src/domain/prayer-record';

test('parses only real calendar dates', () => {
  expect(parseLocalDate('2028-02-29')).toBe('2028-02-29');
  expect(parseLocalDate('2026-02-29')).toBeNull();
  expect(parseLocalDate('2026-13-01')).toBeNull();
  expect(parseLocalDate('2026-1-01')).toBeNull();
  expect(parseLocalDate('2026-11-28T00:00')).toBeNull();
  expect(parseLocalDate(20261128)).toBeNull();
});

test('calendar arithmetic crosses months, years and leap days', () => {
  expect(addDays(localDate('2026-12-31'), 1)).toBe('2027-01-01');
  expect(addDays(localDate('2028-03-01'), -1)).toBe('2028-02-29');
  expect(addDays(localDate('2026-03-28'), 2)).toBe('2026-03-30');
});

test('weeks start on Monday', () => {
  expect(weekdayIndex(localDate('2026-11-30'))).toBe(0);
  expect(weekdayIndex(localDate('2026-11-29'))).toBe(6);
  expect(startOfWeek(localDate('2026-11-28'))).toBe('2026-11-23');
  expect(startOfWeek(localDate('2026-11-30'))).toBe('2026-11-30');
  expect(startOfWeek(localDate('2027-01-01'))).toBe('2026-12-28');
});

describe('local date of an instant', () => {
  const brussels = 'Europe/Brussels';

  test('uses the zone offset, not UTC', () => {
    expect(localDateOf(new Date('2026-11-28T23:30:00Z'), brussels)).toBe(
      '2026-11-29',
    );
    expect(localDateOf(new Date('2026-11-28T22:59:59Z'), brussels)).toBe(
      '2026-11-28',
    );
    expect(
      localDateOf(new Date('2026-11-28T21:30:00Z'), 'Europe/Istanbul'),
    ).toBe('2026-11-29');
  });

  test('is correct on the spring DST day', () => {
    // 29 March 2026: 02:00 CET becomes 03:00 CEST (01:00 UTC).
    expect(localDateOf(new Date('2026-03-28T23:30:00Z'), brussels)).toBe(
      '2026-03-29',
    );
    expect(localDateOf(new Date('2026-03-29T21:59:00Z'), brussels)).toBe(
      '2026-03-29',
    );
    // 22:30 UTC is already 00:30 CEST on the next day.
    expect(localDateOf(new Date('2026-03-29T22:30:00Z'), brussels)).toBe(
      '2026-03-30',
    );
  });

  test('is correct on the autumn DST day', () => {
    // 25 October 2026: 03:00 CEST becomes 02:00 CET (01:00 UTC).
    expect(localDateOf(new Date('2026-10-24T22:30:00Z'), brussels)).toBe(
      '2026-10-25',
    );
    expect(localDateOf(new Date('2026-10-25T22:59:00Z'), brussels)).toBe(
      '2026-10-25',
    );
    expect(localDateOf(new Date('2026-10-25T23:00:00Z'), brussels)).toBe(
      '2026-10-26',
    );
  });

  test('rejects invalid instants and zones', () => {
    expect(() => localDateOf(new Date('nope'), brussels)).toThrow(RangeError);
    expect(isValidTimeZone(brussels)).toBe(true);
    expect(isValidTimeZone('Mars/Olympus')).toBe(false);
    expect(isValidTimeZone('')).toBe(false);
  });
});

test('sunrise is not a prayer', () => {
  expect(PRAYERS).toEqual(['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']);
  expect(isPrayerId('sunrise')).toBe(false);
});

test('decodes only well-formed records', () => {
  const ok = {
    date: '2026-11-28',
    prayer: 'fajr',
    recordedAt: '2026-11-28T05:40:00.000Z',
  };
  expect(decodePrayerRecord(ok)).toEqual(ok);
  expect(decodePrayerRecord({ ...ok, extra: 1 })).toEqual(ok);
  expect(decodePrayerRecord({ ...ok, recordedAt: 'today' })).toBeNull();
  expect(decodePrayerRecord({ ...ok, date: '2026-02-30' })).toBeNull();
  expect(decodePrayerRecord(null)).toBeNull();
});
