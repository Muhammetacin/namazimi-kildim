import {
  activeKerahat,
  KERAHAT_MINUTES,
  kerahatWindows,
} from '../src/domain/kerahat';
import { localDate } from '../src/domain/local-date';
import type { DayPrayerTimes } from '../src/domain/prayer-times';

const at = (iso: string) => new Date(iso);
const day: DayPrayerTimes = {
  date: localDate('2026-12-01'),
  fajr: at('2026-12-01T06:41:00Z'),
  sunrise: at('2026-12-01T07:29:00Z'),
  dhuhr: at('2026-12-01T11:40:00Z'),
  asr: at('2026-12-01T13:42:00Z'),
  maghrib: at('2026-12-01T15:52:00Z'),
  isha: at('2026-12-01T17:31:00Z'),
};

describe('kerahat windows (NK-077, 45 minutes each)', () => {
  test('after sunrise, before Dhuhr and before Maghrib', () => {
    expect(KERAHAT_MINUTES).toBe(45);
    expect(kerahatWindows(day)).toEqual([
      {
        kind: 'sunrise',
        start: at('2026-12-01T07:29:00Z'),
        end: at('2026-12-01T08:14:00Z'),
      },
      {
        kind: 'zeval',
        start: at('2026-12-01T10:55:00Z'),
        end: at('2026-12-01T11:40:00Z'),
      },
      {
        kind: 'sunset',
        start: at('2026-12-01T15:07:00Z'),
        end: at('2026-12-01T15:52:00Z'),
      },
    ]);
  });

  test('start inclusive, end exclusive; nothing between windows', () => {
    expect(activeKerahat(at('2026-12-01T07:29:00Z'), [day])?.kind).toBe(
      'sunrise',
    );
    expect(activeKerahat(at('2026-12-01T08:13:59Z'), [day])?.kind).toBe(
      'sunrise',
    );
    expect(activeKerahat(at('2026-12-01T08:14:00Z'), [day])).toBeNull();
    expect(activeKerahat(at('2026-12-01T10:55:00Z'), [day])?.kind).toBe(
      'zeval',
    );
    expect(activeKerahat(at('2026-12-01T11:40:00Z'), [day])).toBeNull();
    expect(activeKerahat(at('2026-12-01T15:51:59Z'), [day])?.kind).toBe(
      'sunset',
    );
    expect(activeKerahat(at('2026-12-01T15:52:00Z'), [day])).toBeNull();
  });

  test('polar night: no sunrise or sunset, so no window hangs on them', () => {
    const polar = { ...day, sunrise: null, maghrib: null };
    expect(kerahatWindows(polar).map((w) => w.kind)).toEqual(['zeval']);
    expect(kerahatWindows({ ...polar, dhuhr: null })).toEqual([]);
  });

  test('daylight saving day: real instants, 45 real minutes', () => {
    // Europe/Brussels, 2027-03-28: clocks jump 02:00 → 03:00 before sunrise.
    const dst: DayPrayerTimes = {
      ...day,
      date: localDate('2027-03-28'),
      sunrise: at('2027-03-28T05:16:00Z'),
      dhuhr: at('2027-03-28T11:41:00Z'),
      maghrib: at('2027-03-28T18:07:00Z'),
    };
    const [rise] = kerahatWindows(dst);
    expect(rise.end.getTime() - rise.start.getTime()).toBe(45 * 60_000);
  });
});
