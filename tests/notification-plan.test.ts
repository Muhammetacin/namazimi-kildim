import { createPrayerSchedule } from '../src/application/prayer-schedule';
import { addDays, localDate, type LocalDate } from '../src/domain/local-date';
import {
  END_REMINDER_MINUTES,
  MAX_PENDING,
  planNotifications,
  type PlanInput,
} from '../src/domain/notification-plan';
import { PRAYERS, type PrayerId } from '../src/domain/prayer';
import {
  DEFAULT_SETTINGS,
  type NotificationSettings,
  type Settings,
} from '../src/domain/settings';

const schedule = createPrayerSchedule(DEFAULT_SETTINGS);
const notifications: NotificationSettings = {
  ...DEFAULT_SETTINGS.notifications,
};
const none = () => new Set<PrayerId>();

function plan(
  overrides: Partial<Omit<PlanInput, 'now' | 'today'>> & {
    now: string;
    today: string;
  },
  s = notifications,
  sched = schedule,
) {
  return planNotifications({
    settings: s,
    day: (d) => sched.day(d),
    recorded: none,
    ...overrides,
    now: new Date(overrides.now),
    today: localDate(overrides.today),
  });
}
const MIN = 60_000;

test('nothing when reminders are off', () => {
  expect(
    plan(
      { now: '2026-11-29T05:00:00Z', today: '2026-11-29' },
      { ...notifications, enabled: false },
    ),
  ).toEqual([]);
});

test('start reminders at the prayer start for 3 days (0 min), in time order', () => {
  const result = plan({ now: '2026-11-28T23:30:00Z', today: '2026-11-29' });
  expect(result.every((n) => n.kind === 'start')).toBe(true);
  expect(result).toHaveLength(15);
  const dates = new Set(result.map((n) => n.date));
  expect([...dates]).toEqual(['2026-11-29', '2026-11-30', '2026-12-01']);
  const day = schedule.day(localDate('2026-11-29'));
  expect(result[0]).toMatchObject({
    id: '2026-11-29|fajr|start',
    prayer: 'fajr',
    minutesBefore: 0,
  });
  expect(result[0].at).toEqual(day.fajr);
  const times = result.map((n) => n.at.getTime());
  expect(times).toEqual([...times].sort((a, b) => a - b));
});

test.each([0, 5, 15, 30] as const)(
  'lead time %i minutes before each prayer (NK-054)',
  (lead) => {
    const result = plan(
      { now: '2026-11-28T23:30:00Z', today: '2026-11-29' },
      { ...notifications, leadMinutes: lead },
    );
    const day = schedule.day(localDate('2026-11-29'));
    for (const prayer of PRAYERS) {
      const item = result.find((n) => n.id === `2026-11-29|${prayer}|start`);
      expect(item?.at.getTime()).toBe(day[prayer]!.getTime() - lead * MIN);
    }
  },
);

test('only selected prayers are planned', () => {
  const result = plan(
    { now: '2026-11-28T23:30:00Z', today: '2026-11-29' },
    {
      ...notifications,
      prayers: {
        fajr: false,
        dhuhr: true,
        asr: false,
        maghrib: false,
        isha: true,
      },
      endReminder: true,
    },
  );
  expect(new Set(result.map((n) => n.prayer))).toEqual(
    new Set(['dhuhr', 'isha']),
  );
});

test('past instants are left out', () => {
  const day = schedule.day(localDate('2026-11-29'));
  const now = new Date(day.dhuhr!.getTime() + MIN).toISOString();
  const result = plan({ now, today: '2026-11-29' });
  expect(result.find((n) => n.id === '2026-11-29|fajr|start')).toBeUndefined();
  expect(result.find((n) => n.id === '2026-11-29|dhuhr|start')).toBeUndefined();
  expect(result.find((n) => n.id === '2026-11-29|asr|start')).toBeDefined();
});

describe('end reminders (NK-055)', () => {
  const withEnd = { ...notifications, endReminder: true };
  test('15 minutes before the next event: Sabah ends at sunrise, Yatsı at the next Sabah', () => {
    const result = plan(
      { now: '2026-11-28T23:30:00Z', today: '2026-11-29' },
      withEnd,
    );
    const d = schedule.day(localDate('2026-11-29'));
    const next = schedule.day(localDate('2026-11-30'));
    const end = (prayer: PrayerId) =>
      result.find((n) => n.id === `2026-11-29|${prayer}|end`)!.at.getTime();
    const q = END_REMINDER_MINUTES * MIN;
    expect(end('fajr')).toBe(d.sunrise!.getTime() - q);
    expect(end('dhuhr')).toBe(d.asr!.getTime() - q);
    expect(end('asr')).toBe(d.maghrib!.getTime() - q);
    expect(end('maghrib')).toBe(d.isha!.getTime() - q);
    expect(end('isha')).toBe(next.fajr!.getTime() - q);
    // 3 days × 5 × 2, plus last night's Yatsı end (before today's Sabah).
    expect(result).toHaveLength(31);
    expect(result[0].id).toBe('2026-11-28|isha|end');
  });

  test("yesterday's Yatsı end reminder is kept after midnight", () => {
    const result = plan(
      { now: '2026-11-29T00:30:00Z', today: '2026-11-29' },
      withEnd,
    );
    expect(result[0]).toMatchObject({ id: '2026-11-28|isha|end' });
    expect(
      result.find((n) => n.id === '2026-11-28|isha|start'),
    ).toBeUndefined();
  });

  test('no end reminder for a recorded prayer; undo plans it again (NK-056)', () => {
    const recorded = new Map<LocalDate, Set<PrayerId>>([
      [localDate('2026-11-29'), new Set<PrayerId>(['dhuhr'])],
    ]);
    const input = { now: '2026-11-29T08:00:00Z', today: '2026-11-29' };
    const marked = plan(
      { ...input, recorded: (d) => recorded.get(d) ?? new Set() },
      withEnd,
    );
    expect(marked.find((n) => n.id === '2026-11-29|dhuhr|end')).toBeUndefined();
    expect(marked.find((n) => n.id === '2026-11-29|dhuhr|start')).toBeDefined();
    const undone = plan(input, withEnd);
    expect(undone.find((n) => n.id === '2026-11-29|dhuhr|end')).toBeDefined();
  });

  test('a period shorter than 15 minutes gets no end reminder', () => {
    const base = schedule.day(localDate('2026-11-29'));
    const short = (d: LocalDate) => {
      const day = schedule.day(d);
      return d === '2026-11-29'
        ? { ...day, sunrise: new Date(base.fajr!.getTime() + 10 * MIN) }
        : day;
    };
    const result = plan(
      { now: '2026-11-28T23:30:00Z', today: '2026-11-29', day: short },
      withEnd,
    );
    expect(result.find((n) => n.id === '2026-11-29|fajr|end')).toBeUndefined();
  });
});

test('polar day or night: missing times are skipped, not guessed', () => {
  const tromso: Settings = {
    ...DEFAULT_SETTINGS,
    location: {
      name: 'Tromsø',
      latitude: 69.65,
      longitude: 18.96,
      countryCode: 'NO',
    },
    timeZone: 'Europe/Oslo',
    method: 'muslimWorldLeague',
    highLatitudeRule: 'recommended',
  };
  const sched = createPrayerSchedule(tromso);
  const result = plan(
    { now: '2026-06-20T00:00:00Z', today: '2026-06-20' },
    { ...notifications, endReminder: true },
    sched,
  );
  for (const n of result) expect(Number.isFinite(n.at.getTime())).toBe(true);
});

test('never more than the iOS limit, also with long windows', () => {
  const result = plan(
    { now: '2026-11-28T23:30:00Z', today: '2026-11-29', days: 30 },
    { ...notifications, endReminder: true },
  );
  expect(result.length).toBe(MAX_PENDING);
  expect(MAX_PENDING).toBeLessThan(64);
  // The earliest are kept.
  expect(result[0].id).toBe('2026-11-28|isha|end');
  expect(result.at(-1)!.at.getTime()).toBeGreaterThan(result[0].at.getTime());
});

test('DST: on 2026-03-29 (Brussels) times follow the new offset', () => {
  const result = plan({ now: '2026-03-28T23:30:00Z', today: '2026-03-29' });
  const day = schedule.day(localDate('2026-03-29'));
  const dhuhr = result.find((n) => n.id === '2026-03-29|dhuhr|start')!;
  expect(dhuhr.at).toEqual(day.dhuhr);
  const local = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Brussels',
    hour: '2-digit',
    minute: '2-digit',
  }).format(dhuhr.at);
  // Dhuhr is around 13:5x in summer time (it was ~12:5x before the change).
  expect(local.startsWith('13:')).toBe(true);
  expect(addDays(localDate('2026-03-29'), 1)).toBe('2026-03-30');
});

test('another time zone: Istanbul times come from the Istanbul schedule', () => {
  const istanbul = createPrayerSchedule({
    ...DEFAULT_SETTINGS,
    location: {
      name: 'İstanbul',
      latitude: 41.01,
      longitude: 28.97,
      countryCode: 'TR',
    },
    timeZone: 'Europe/Istanbul',
  });
  const result = plan(
    { now: '2026-11-28T20:00:00Z', today: '2026-11-29' },
    notifications,
    istanbul,
  );
  expect(result[0].at).toEqual(istanbul.day(localDate('2026-11-29')).fajr);
});

test('excuse mode: no reminders on excused days, back afterwards (NK-111)', () => {
  const items = plan({
    now: '2026-11-29T05:00:00Z',
    today: '2026-11-29',
    excused: (date) => date === '2026-11-29' || date === '2026-11-30',
  });
  expect(items.some((i) => i.date === '2026-11-29')).toBe(false);
  expect(items.some((i) => i.date === '2026-11-30')).toBe(false);
  expect(items.some((i) => i.date === '2026-12-01')).toBe(true);
});
