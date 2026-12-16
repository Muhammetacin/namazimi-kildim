import { parseImport, serializeExport } from '../src/application/data-transfer';
import { createPrayerSchedule } from '../src/application/prayer-schedule';
import {
  activeExcuse,
  decodeExcusePeriods,
  endExcuse,
  isExcused,
  MAX_EXCUSE_PERIODS,
  startExcuse,
  type ExcusePeriod,
} from '../src/domain/excuse';
import { addDays, localDate } from '../src/domain/local-date';
import { planNotifications } from '../src/domain/notification-plan';
import { PRAYERS, type PrayerId } from '../src/domain/prayer';
import { DEFAULT_SETTINGS } from '../src/domain/settings';
import { currentStreak, periodStats } from '../src/domain/statistics';

// QA (PR 148, bug: Mazeret modu could not be turned off).
const d = localDate;

describe('turning excuse mode off (stopped periods)', () => {
  test('a days-limited period with its end in the future is cut to today', () => {
    const on = startExcuse([], d('2026-12-14'), 7); // to 2026-12-20
    const off = endExcuse(on, d('2026-12-16'));
    expect(off).toEqual([
      { from: '2026-12-14', to: '2026-12-16', stopped: true },
    ]);
    expect(activeExcuse(off, d('2026-12-16'))).toBeNull();
    expect(isExcused(off, d('2026-12-14'))).toBe(true);
    expect(isExcused(off, d('2026-12-16'))).toBe(true);
    expect(isExcused(off, d('2026-12-17'))).toBe(false);
    expect(isExcused(off, d('2026-12-20'))).toBe(false);
  });

  test('turning off twice the same day changes nothing', () => {
    const off = endExcuse(
      startExcuse([], d('2026-12-10'), null),
      d('2026-12-16'),
    );
    expect(endExcuse(off, d('2026-12-16'))).toEqual(off);
  });

  test('on again on a later day keeps the stopped period as history', () => {
    const off = endExcuse(
      startExcuse([], d('2026-12-10'), null),
      d('2026-12-12'),
    );
    const again = startExcuse(off, d('2026-12-16'), 3);
    expect(again).toEqual([
      { from: '2026-12-10', to: '2026-12-12', stopped: true },
      { from: '2026-12-16', to: '2026-12-18' },
    ]);
    expect(activeExcuse(again, d('2026-12-16'))).toEqual({
      from: '2026-12-16',
      to: '2026-12-18',
    });
    expect(isExcused(again, d('2026-12-13'))).toBe(false);
    expect(isExcused(again, d('2026-12-12'))).toBe(true);
  });

  test('on again the same day with a number of days', () => {
    const today = d('2026-12-16');
    const off = endExcuse(startExcuse([], d('2026-12-10'), null), today);
    expect(startExcuse(off, today, 3)).toEqual([
      { from: '2026-12-10', to: '2026-12-15' },
      { from: '2026-12-16', to: '2026-12-18' },
    ]);
  });

  test('many on/off toggles the same day do not pile up periods', () => {
    const today = d('2026-12-16');
    let periods: ExcusePeriod[] = startExcuse([], d('2026-12-10'), null);
    for (let i = 0; i < 20; i++) {
      periods = endExcuse(periods, today);
      expect(activeExcuse(periods, today)).toBeNull();
      periods = startExcuse(periods, today, null);
      expect(activeExcuse(periods, today)).not.toBeNull();
    }
    periods = endExcuse(periods, today);
    expect(periods).toEqual([
      { from: '2026-12-10', to: '2026-12-15' },
      { from: '2026-12-16', to: '2026-12-16', stopped: true },
    ]);
    for (const day of ['2026-12-10', '2026-12-15', '2026-12-16']) {
      expect(isExcused(periods, d(day))).toBe(true);
    }
  });

  test('the period limit still applies with stopped periods', () => {
    let periods: ExcusePeriod[] = [];
    let day = d('2026-01-01');
    for (let i = 0; i < MAX_EXCUSE_PERIODS + 5; i++) {
      periods = endExcuse(startExcuse(periods, day, null), day);
      day = addDays(day, 2);
    }
    expect(periods).toHaveLength(MAX_EXCUSE_PERIODS);
    expect(periods.every((p) => p.stopped === true)).toBe(true);
  });
});

describe('decoding the stopped mark', () => {
  test('only a literal true on a closed period is kept', () => {
    expect(
      decodeExcusePeriods([
        { from: '2026-12-01', to: '2026-12-02', stopped: true },
        { from: '2026-12-03', to: '2026-12-04', stopped: 'true' },
        { from: '2026-12-05', to: '2026-12-06', stopped: false },
        { from: '2026-12-07', to: null, stopped: true },
      ]),
    ).toEqual([
      { from: '2026-12-01', to: '2026-12-02', stopped: true },
      { from: '2026-12-03', to: '2026-12-04' },
      { from: '2026-12-05', to: '2026-12-06' },
      { from: '2026-12-07', to: null },
    ]);
  });

  test('settings stored by 3.11.0/3.11.1 after an attempt to turn off', () => {
    // 3.11.1 stored "off" as a period ending today without a mark. After the
    // update it still shows as on for the rest of that day; one more tap
    // turns it off. From the next day it is off by itself.
    const legacy = decodeExcusePeriods([
      { from: '2026-12-10', to: '2026-12-16' },
    ]);
    expect(activeExcuse(legacy, d('2026-12-16'))).not.toBeNull();
    const off = endExcuse(legacy, d('2026-12-16'));
    expect(activeExcuse(off, d('2026-12-16'))).toBeNull();
    expect(isExcused(off, d('2026-12-16'))).toBe(true);
    expect(activeExcuse(legacy, d('2026-12-17'))).toBeNull();
  });

  test('a stopped period survives data export and import', () => {
    const excuse = endExcuse(
      startExcuse([], d('2026-12-10'), null),
      d('2026-12-16'),
    );
    const text = serializeExport({
      format: 'namazimi-kildim-export',
      version: 1,
      exportedAt: '2026-12-16T12:00:00.000Z',
      settings: { ...DEFAULT_SETTINGS, excuse },
      records: [],
    });
    const parsed = parseImport(text);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.settings.excuse).toEqual(excuse);
    expect(activeExcuse(parsed.settings.excuse, d('2026-12-16'))).toBeNull();
  });
});

describe('consumers after turning off', () => {
  const today = d('2026-12-16');
  const off = endExcuse(startExcuse([], d('2026-12-14'), null), today);
  const excused = (date: string) => isExcused(off, d(date));

  test('reminders: none for the rest of today, back from tomorrow', () => {
    const schedule = createPrayerSchedule(DEFAULT_SETTINGS);
    const items = planNotifications({
      now: new Date('2026-12-16T03:00:00Z'),
      today,
      settings: DEFAULT_SETTINGS.notifications,
      day: (date) => schedule.day(date),
      recorded: () => new Set<PrayerId>(),
      excused: (date) => isExcused(off, date),
    });
    expect(items.some((i) => i.date === '2026-12-16')).toBe(false);
    expect(items.some((i) => i.date === '2026-12-17')).toBe(true);
  });

  test('statistics and streak treat the stopped days as excused', () => {
    const counts = new Map([
      [d('2026-12-12'), PRAYERS.length],
      [d('2026-12-13'), PRAYERS.length],
    ]);
    expect(currentStreak(counts, today, 400, excused)).toBe(2);
    expect(
      periodStats(counts, d('2026-12-01'), d('2026-12-31'), today, excused),
    ).toEqual({ prayed: 10, completeDays: 2, elapsedDays: 13 });
  });
});
