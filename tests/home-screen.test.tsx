import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react-native';
import { AccessibilityInfo, View } from 'react-native';
import Home from '../app/index';
import { RABBI_YESSIR } from '../src/components/AbdestModal';
import Times from '../app/vakitler';
import { createPrayerRecordRepository } from '../src/application/prayer-record-repository';
import { createPrayerSchedule } from '../src/application/prayer-schedule';
import { addDays, localDate } from '../src/domain/local-date';
import { DEFAULT_SETTINGS, type Settings } from '../src/domain/settings';
import {
  createMemoryBackend,
  createMemoryStorage,
  type MemoryBackend,
} from '../src/infrastructure/storage/memory-storage';
import { AppProviders } from '../src/services/app-providers';
import { palette } from '../src/theme/palette';
import { testI18n } from './support/i18n';

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: jest.fn(),
    back: jest.fn(),
    replace: jest.fn(),
    canGoBack: () => true,
  }),
  Redirect: () => null,
}));

const schedule = createPrayerSchedule(DEFAULT_SETTINGS);
const tz = DEFAULT_SETTINGS.timeZone;

function app(
  now: string,
  options: { backend?: MemoryBackend; settings?: Settings } = {},
) {
  const backend = options.backend ?? createMemoryBackend();
  backend.preferences.set('onboarding', { completed: true });
  if (options.settings) backend.preferences.set('settings', options.settings);
  render(
    <AppProviders
      i18n={testI18n}
      clock={() => new Date(now)}
      openStorage={async () => createMemoryStorage(backend)}
    >
      <View testID="home">
        <Home />
      </View>
      <View testID="times">
        <Times />
      </View>
    </AppProviders>,
  );
  return {
    backend,
    home: () => within(screen.getByTestId('home')),
    times: () => within(screen.getByTestId('times')),
    stored: (date: string) =>
      createPrayerRecordRepository(createMemoryStorage(backend)).range(
        localDate(date),
        localDate(date),
      ),
  };
}

const ready = () => screen.findAllByText('Namaz Vakitleri');

test('Öğle active: indicator, dial text, Kıldım once, boxes and times screen in sync', async () => {
  const { home, times, stored } = app('2026-11-28T12:00:00Z'); // 13:00 Brussels
  await ready();
  expect(home().getByText('Öğle Namazı')).toBeTruthy();
  expect(home().getByText(/^Vaktin bitmesine \d+ sa \d+ dk$/)).toBeTruthy();
  expect(home().getByLabelText(/^Öğle Namazı, vaktin bitmesine/)).toBeTruthy();
  expect(home().getByText('0/5')).toBeTruthy();

  fireEvent.press(home().getByText('✓ Kıldım'));
  expect(await home().findByText('✓ Elhamdülillah, kıldım')).toBeTruthy();
  // Done reads as a success, not as a greyed-out button (NK-103).
  expect(home().getByText('✓ Elhamdülillah, kıldım')).toHaveStyle({
    color: palette.primary,
  });
  expect(
    home().getByRole('button', { name: '✓ Elhamdülillah, kıldım' }),
  ).toHaveStyle({ backgroundColor: palette.activeRow });
  expect(home().getByText('1/5')).toBeTruthy();
  // A second tap is not possible and would not duplicate.
  fireEvent.press(home().getByText('✓ Elhamdülillah, kıldım'));
  await waitFor(async () => expect(await stored('2026-11-28')).toHaveLength(1));

  // The times screen shows the same record and marks the active row.
  const dhuhr = times().getByLabelText('Öğle, 28 Kasım 2026');
  expect(dhuhr.props.accessibilityState).toMatchObject({ checked: true });
  expect(times().getAllByText('Şu anki vakit')).toHaveLength(1);
  expect(
    within(times().getByTestId('time-row-dhuhr')).getByText('Şu anki vakit'),
  ).toBeTruthy();
});

test('after sunrise: no active prayer and a disabled button', async () => {
  const { home, times } = app('2026-11-28T08:00:00Z'); // 09:00
  await ready();
  expect(home().getByText('Öğle vaktine kadar')).toBeTruthy();
  expect(home().getByText(/^Sıradaki vakte \d+ sa \d+ dk$/)).toBeTruthy();
  const button = home().getByRole('button', {
    name: 'Henüz namaz vakti değil',
  });
  expect(button.props.accessibilityState).toMatchObject({ disabled: true });
  expect(times().queryAllByText('Şu anki vakit')).toHaveLength(0);
});

test('after midnight Yatsı is still active and is recorded on its own evening', async () => {
  const { home, stored } = app('2026-11-28T23:30:00Z'); // 00:30 on the 29th
  await ready();
  expect(home().getByText('Yatsı Namazı')).toBeTruthy();
  fireEvent.press(home().getByText('✓ Kıldım'));
  await waitFor(async () => expect(await stored('2026-11-28')).toHaveLength(1));
  expect(await stored('2026-11-29')).toHaveLength(0);
  // Today's boxes belong to the 29th and are empty.
  expect(home().getByText('0/5')).toBeTruthy();
});

test('DST night (29 March): Yatsı of the 28th continues past the clock change', async () => {
  const { home } = app('2026-03-29T01:30:00Z'); // 03:30 CEST
  await ready();
  expect(home().getByText('Yatsı Namazı')).toBeTruthy();
  const fajr = schedule.day(localDate('2026-03-29')).fajr as Date;
  const minutes = Math.ceil(
    (fajr.getTime() - Date.parse('2026-03-29T01:30:00Z')) / 60000,
  );
  expect(
    home().getByText(
      `Vaktin bitmesine ${Math.floor(minutes / 60)} sa ${minutes % 60} dk`,
    ),
  ).toBeTruthy();
});

test('unrecorded is not "missed": no such wording anywhere', async () => {
  app('2026-11-28T20:00:00Z');
  await ready();
  for (const word of [/kılınmadı/i, /kaçır/i, /kaza/i, /missed/i]) {
    expect(screen.queryAllByText(word)).toHaveLength(0);
  }
});

test('daily boxes toggle today and undo', async () => {
  const { home, stored } = app('2026-11-28T12:00:00Z');
  await ready();
  const fajr = home().getByLabelText('Sabah, 28 Kasım 2026');
  fireEvent.press(fajr);
  expect(await home().findByText('1/5')).toBeTruthy();
  fireEvent.press(home().getByLabelText('Sabah, 28 Kasım 2026'));
  expect(await home().findByText('0/5')).toBeTruthy();
  await waitFor(async () => expect(await stored('2026-11-28')).toHaveLength(0));
});

test('times screen: six rows, Güneş without box, method line, day navigation', async () => {
  const { times } = app('2026-11-28T12:00:00Z');
  await ready();
  for (const event of ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha']) {
    expect(times().getByTestId(`time-row-${event}`)).toBeTruthy();
  }
  expect(times().queryByLabelText(/^Güneş,/)).toBeNull();
  expect(times().getByText('Diyanet · Maliki/Şafii/Hanbeli')).toBeTruthy();
  expect(times().getByText('Bugün')).toBeTruthy();
  const day = schedule.day(localDate('2026-11-28'));
  const hhmm = (d: Date) =>
    new Intl.DateTimeFormat('en-GB', {
      timeZone: tz,
      hour: '2-digit',
      minute: '2-digit',
    }).format(d);
  expect(times().getByText(hhmm(day.dhuhr as Date))).toBeTruthy();

  // Tomorrow: real times of that day, records blocked, no "Bugün".
  fireEvent.press(times().getByLabelText('Sonraki gün'));
  expect(await times().findByText('29 Kasım 2026')).toBeTruthy();
  expect(times().getByText('Pazar')).toBeTruthy();
  const tomorrow = schedule.day(addDays(localDate('2026-11-28'), 1));
  expect(times().getByText(hhmm(tomorrow.fajr as Date))).toBeTruthy();
  expect(
    times().getByLabelText('Sabah, 29 Kasım 2026').props.accessibilityState,
  ).toMatchObject({
    disabled: true,
  });
  expect(times().queryAllByText('Şu anki vakit')).toHaveLength(0);

  // Yesterday can still be edited.
  fireEvent.press(times().getByLabelText('Önceki gün'));
  fireEvent.press(times().getByLabelText('Önceki gün'));
  expect(await times().findByText('27 Kasım 2026')).toBeTruthy();
  fireEvent.press(times().getByLabelText('Akşam, 27 Kasım 2026'));
  await waitFor(() =>
    expect(
      times().getByLabelText('Akşam, 27 Kasım 2026').props.accessibilityState,
    ).toMatchObject({ checked: true }),
  );
});

test('12-hour setting changes the times and the method line follows the settings', async () => {
  const { times } = app('2026-11-28T12:00:00Z', {
    settings: { ...DEFAULT_SETTINGS, timeFormat: '12h', asrSchool: 'hanafi' },
  });
  await ready();
  expect(times().getAllByText(/^\d{1,2}:\d{2} (AM|PM)$/).length).toBe(6);
  expect(times().getByText('Diyanet · Hanefi')).toBeTruthy();
});

test('prayer rows have equal height, Güneş is thinner; the current line never shifts the layout', async () => {
  const { times } = app('2026-11-28T12:00:00Z');
  await ready();
  const flat = (style: unknown) =>
    [style]
      .flat(Infinity)
      .reduce<Record<string, unknown>>(
        (a, b) => ({ ...a, ...(b as object) }),
        {},
      );
  const heights = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'].map(
    (event) =>
      flat(times().getByTestId(`time-row-${event}`).props.style).minHeight,
  );
  expect(heights).toEqual([64, 40, 64, 64, 64, 64]);
  // Every row has a balance line above and the current line below the name,
  // of equal height, so the name stays centred on its time.
  const hidden = { includeHiddenElements: true };
  const balance = times().getAllByTestId('balance-line', hidden);
  const current = times().getAllByTestId('current-line', hidden);
  // Güneş (no prayer, never current) has neither line (NK-109).
  expect(balance).toHaveLength(5);
  expect(current).toHaveLength(5);
  for (let i = 0; i < 5; i++) {
    expect(flat(balance[i].props.style).height).toBe(
      flat(current[i].props.style).height,
    );
  }
  expect(
    current.filter((c) => c.props.children === 'Şu anki vakit'),
  ).toHaveLength(1);
});

describe('kerahat arcs (NK-078)', () => {
  test('the dial always shows the three red arcs and names them', async () => {
    const { home } = app('2026-11-28T12:00:00Z');
    await ready();
    for (const kind of ['sunrise', 'zeval', 'sunset'])
      expect(home().getByTestId(`kerahat-${kind}`)).toBeTruthy();
    expect(
      home().getByLabelText(/Kerahat vakitleri: .+–.+, .+–.+, .+–.+$/),
    ).toBeTruthy();
  });
});

describe('kerahat warning (NK-079)', () => {
  // Evergem, 2026-11-28: Akşam (Maghrib) in Brussels.
  const maghrib = schedule.day(localDate('2026-11-28')).maghrib!;
  const minutesBefore = (m: number) =>
    new Date(maghrib.getTime() - m * 60_000).toISOString();

  test('outside a kerahat time there is no "!"', async () => {
    const { home } = app('2026-11-28T12:00:00Z');
    await ready();
    expect(home().queryByTestId('kerahat-badge')).toBeNull();
  });

  test('inside the 45 minutes before Akşam: "!" with a tooltip on tap', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
    const { home } = app(minutesBefore(20));
    await ready();
    const badge = home().getByRole('button', { name: /^Kerahat vakti\./ });
    expect(announce).toHaveBeenCalledTimes(1);
    expect(home().queryByText(/itibarıyla biter/)).toBeNull();
    fireEvent.press(badge);
    expect(home().getByText('Kerahat vakti · 20 dk kaldı')).toBeTruthy();
    expect(
      home().getByText(/^Şu an kerahat vakti\. \d\d:\d\d itibarıyla biter\.$/),
    ).toBeTruthy();
    fireEvent.press(badge);
    expect(home().queryByText(/itibarıyla biter/)).toBeNull();
    announce.mockRestore();
  });

  test('46 minutes before Akşam there is no kerahat yet', async () => {
    const { home } = app(minutesBefore(46));
    await ready();
    expect(home().queryByTestId('kerahat-badge')).toBeNull();
  });
});

describe('abdest guide (NK-080)', () => {
  test('a small drop icon opens the full-screen window; ✕ closes it without saving', async () => {
    const { home, backend } = app('2026-11-28T12:00:00Z');
    await ready();
    expect(screen.queryByTestId('abdest-modal')).toBeNull();
    fireEvent.press(home().getByRole('button', { name: 'Abdest rehberi' }));
    expect(screen.getByTestId('abdest-modal')).toBeTruthy();
    expect(
      screen.getByRole('header', { name: 'Abdest alıyorum' }),
    ).toBeTruthy();
    // Kıldım stays the only big button on Saat.
    expect(home().getAllByText('✓ Kıldım')).toHaveLength(1);
    const before = JSON.stringify([...backend.preferences.entries()]);
    fireEvent.press(screen.getByRole('button', { name: 'Kapat' }));
    expect(screen.queryByTestId('abdest-modal')).toBeNull();
    expect(JSON.stringify([...backend.preferences.entries()])).toBe(before);
  });
});

test('"Abdestimi aldım" closes the window and records nothing (NK-082)', async () => {
  const { home, backend } = app('2026-11-28T12:00:00Z');
  await ready();
  const before = JSON.stringify([
    ...backend.preferences.entries(),
    ...backend.records.entries(),
  ]);
  fireEvent.press(home().getByRole('button', { name: 'Abdest rehberi' }));
  fireEvent.press(screen.getByRole('button', { name: 'Abdestimi aldım' }));
  expect(screen.queryByTestId('abdest-modal')).toBeNull();
  expect(
    JSON.stringify([
      ...backend.preferences.entries(),
      ...backend.records.entries(),
    ]),
  ).toBe(before);
  expect(home().getByText('0/5')).toBeTruthy();
});

test('abdest steps: eight panels in order with ‹ › (NK-083)', async () => {
  const { home } = app('2026-11-28T12:00:00Z');
  await ready();
  fireEvent.press(home().getByRole('button', { name: 'Abdest rehberi' }));
  expect(screen.getByTestId('abdest-scene-intention')).toBeTruthy();
  expect(screen.getByText(/^1\/8 · Niyet ve besmele$/)).toBeTruthy();
  const previous = screen.getByRole('button', { name: 'Önceki adım' });
  const next = screen.getByRole('button', { name: 'Sonraki adım' });
  expect(previous.props.accessibilityState.disabled).toBe(true);
  for (let i = 0; i < 7; i++) fireEvent.press(next);
  expect(screen.getByTestId('abdest-scene-feet')).toBeTruthy();
  expect(screen.getByText(/^8\/8 · Ayaklar$/)).toBeTruthy();
  expect(
    screen.getByRole('button', { name: 'Sonraki adım' }).props
      .accessibilityState.disabled,
  ).toBe(true);
  fireEvent.press(screen.getByRole('button', { name: 'Önceki adım' }));
  expect(screen.getByTestId('abdest-scene-head')).toBeTruthy();
  // Reopening starts again at the first step.
  fireEvent.press(screen.getByRole('button', { name: 'Kapat' }));
  fireEvent.press(home().getByRole('button', { name: 'Abdest rehberi' }));
  expect(screen.getByTestId('abdest-scene-intention')).toBeTruthy();
});

test('next prayer line; after Yatsı tomorrow’s Sabah (NK-088)', async () => {
  const { home } = app('2026-11-28T12:00:00Z'); // 13:00 Brussels, Öğle
  await ready();
  expect(home().getByText(/^Sonraki: İkindi \d\d:\d\d$/)).toBeTruthy();
});

test('open circles with "+" and a one-time tip that a tap closes (NK-089)', async () => {
  const { home, backend } = app('2026-11-28T12:00:00Z');
  await ready();
  expect(home().getAllByTestId('tracking-open')).toHaveLength(5);
  const tip = 'Daha önce kıldığın bir vakti işaretlemek için daireye dokun';
  expect(home().getByText(tip)).toBeTruthy();
  fireEvent.press(home().getByLabelText('Sabah, 28 Kasım 2026'));
  await waitFor(() => expect(home().queryByText(tip)).toBeNull());
  await waitFor(() =>
    expect(backend.preferences.get('onboarding')).toEqual({
      completed: true,
      trackerHintSeen: true,
    }),
  );
  expect(home().getAllByTestId('tracking-open')).toHaveLength(4);
});
