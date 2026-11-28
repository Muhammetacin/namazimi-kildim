import { runSelfTest, SELF_TEST_CHECKS } from '../src/domain/self-test';
import { formatClockTime, formatCountdown } from '../src/domain/time-format';

test('24-hour times are always HH:mm in the location time zone', () => {
  const instant = new Date('2026-11-28T05:05:00Z');
  expect(formatClockTime(instant, 'Europe/Brussels', '24h')).toBe('06:05');
  expect(formatClockTime(instant, 'Europe/Istanbul', '24h')).toBe('08:05');
  expect(formatClockTime(instant, 'America/New_York', '24h')).toBe('00:05');
});

test('12-hour times include a day period', () => {
  const evening = new Date('2026-11-28T17:30:00Z');
  expect(formatClockTime(evening, 'Europe/Brussels', '12h', 'en')).toBe(
    '6:30 PM',
  );
  expect(formatClockTime(evening, 'Europe/Brussels', '12h', 'tr')).toMatch(
    /6:30/,
  );
});

test('countdown formatting', () => {
  expect(formatCountdown(0)).toBe('0:00:00');
  expect(formatCountdown(4 * 3600_000 + 52 * 60_000 + 9_000)).toBe('4:52:09');
  expect(formatCountdown(59_999)).toBe('0:00:59');
  expect(formatCountdown(-5)).toBe('0:00:00');
});

test.each(['UTC', 'Asia/Tokyo', 'America/Los_Angeles'])(
  'the on-device self test passes on Node (device time zone %s)',
  (zone) => {
    const original = process.env.TZ;
    process.env.TZ = zone;
    try {
      const result = runSelfTest();
      const details = SELF_TEST_CHECKS.map((c) => `${c.name}: ${c.actual()}`);
      expect({ result, details }).toMatchObject({
        result: { ok: true, failed: [] },
      });
    } finally {
      process.env.TZ = original;
    }
  },
);
