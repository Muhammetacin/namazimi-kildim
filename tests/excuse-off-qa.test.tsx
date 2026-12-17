import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import Tracking from '../app/takip/index';
import { type PrayerId } from '../src/domain/prayer';
import { DEFAULT_SETTINGS } from '../src/domain/settings';
import {
  createMemoryBackend,
  createMemoryStorage,
  type MemoryBackend,
} from '../src/infrastructure/storage/memory-storage';
import { AppProviders } from '../src/services/app-providers';
import { createFakeNotifications } from './support/fake-notifications';
import { testI18n } from './support/i18n';

// QA (PR 149, bug 3.11.2: today kept its dashed outline after turning
// Mazeret modu off). Owner: off means today is a normal day again at once.

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: jest.fn(),
    back: jest.fn(),
    replace: jest.fn(),
    canGoBack: () => true,
  }),
  useLocalSearchParams: () => ({}),
  Redirect: () => null,
}));

// 29 November 2026 (Sunday), 13:00 Brussels: Öğle open, İkindi still to come.
const NOW = '2026-11-29T12:00:00Z';
const TODAY = '2026-11-29';

function setup(excuse: unknown) {
  const backend: MemoryBackend = createMemoryBackend();
  backend.preferences.set('onboarding', {
    completed: true,
    startedOn: '2026-11-01',
  });
  backend.preferences.set('settings', { ...DEFAULT_SETTINGS, excuse });
  const fake = createFakeNotifications('granted');
  render(
    <AppProviders
      i18n={testI18n}
      clock={() => new Date(NOW)}
      openStorage={async () => createMemoryStorage(backend)}
      notifications={fake.port}
    >
      <Tracking />
    </AppProviders>,
  );
  return { backend, fake };
}

function seed(backend: MemoryBackend, date: string, prayers: PrayerId[]) {
  for (const prayer of prayers)
    backend.records.set(`${date}|${prayer}`, {
      date,
      prayer,
      recordedAt: `${date}T10:00:00.000Z`,
    });
}

const style = async (id: string) =>
  StyleSheet.flatten(
    (await screen.findByTestId(id, { includeHiddenElements: true })).props
      .style,
  );
const dashed = async (date: string) =>
  (await style(`heat-${date}`)).borderStyle === 'dashed';
const yearExcused = async (date: string) =>
  (await style(`year-${date}`)).backgroundColor === 'transparent';
const savedExcuse = (backend: MemoryBackend) =>
  (backend.preferences.get('settings') as { excuse: unknown }).excuse;

async function turnOff() {
  fireEvent.press(await screen.findByLabelText('Mazeret modu açık'));
  fireEvent.press(screen.getByRole('switch', { name: 'Mazeret modu' }));
  fireEvent.press(screen.getByTestId('excuse-close'));
  await screen.findByLabelText('Mazeret modu');
}

describe('Mazeret modu off: today is a normal day again (QA PR 149)', () => {
  test('reminders for the rest of today are scheduled again right after off', async () => {
    const { fake } = setup([{ from: '2026-11-27', to: null }]);
    await screen.findByText('Kasım 2026');
    await waitFor(() => expect(fake.state.replaceCalls).toBeGreaterThan(0));
    expect(fake.state.pending.some((p) => p.id.startsWith(TODAY))).toBe(false);

    await turnOff();
    await waitFor(() =>
      expect(
        fake.state.pending.some((p) => p.id === `${TODAY}|asr|start`),
      ).toBe(true),
    );
  });

  test('week view: today loses the outline at once, earlier days keep it', async () => {
    setup([{ from: '2026-11-27', to: null }]);
    fireEvent.press(await screen.findByRole('tab', { name: 'Hafta' }));
    expect(await dashed(TODAY)).toBe(true);
    await turnOff();
    await waitFor(async () => expect(await dashed(TODAY)).toBe(false));
    expect(await dashed('2026-11-28')).toBe(true);
    expect(await dashed('2026-11-27')).toBe(true);
  });

  test('year view: today loses the excused look at once, earlier days keep it', async () => {
    setup([{ from: '2026-11-27', to: null }]);
    fireEvent.press(await screen.findByRole('tab', { name: 'Yıl' }));
    expect(await yearExcused(TODAY)).toBe(true);
    await turnOff();
    await waitFor(async () => expect(await yearExcused(TODAY)).toBe(false));
    expect(await yearExcused('2026-11-28')).toBe(true);
  });

  test('legend entry goes away when today was the only excused day', async () => {
    setup([{ from: TODAY, to: null }]);
    await screen.findByText('Kasım 2026');
    expect(await screen.findByTestId('legend-excuse')).toBeTruthy();
    await turnOff();
    await waitFor(() =>
      expect(screen.queryByTestId('legend-excuse')).toBeNull(),
    );
    expect(await dashed(TODAY)).toBe(false);
  });

  test("today's prayers count in Kılınan again right after off", async () => {
    const env = setup([{ from: '2026-11-27', to: null }]);
    seed(env.backend, TODAY, ['fajr', 'dhuhr']);
    await screen.findByText('Kasım 2026');
    const kilinan = () =>
      screen.getByLabelText(/^Bu ay kılınan: /).props.accessibilityLabel;
    await waitFor(() => expect(kilinan()).toMatch(/^Bu ay kılınan: 0 Namaz/));
    await turnOff();
    await waitFor(() => expect(kilinan()).toMatch(/^Bu ay kılınan: 2 Namaz/));
  });

  test('3.11.2 settings (turned off today, `stopped`): today normal, mode off, earlier days excused', async () => {
    const { backend, fake } = setup([
      { from: '2026-11-27', to: TODAY, stopped: true },
    ]);
    await screen.findByText('Kasım 2026');
    expect(await screen.findByLabelText('Mazeret modu')).toBeTruthy();
    expect(screen.queryByLabelText('Mazeret modu açık')).toBeNull();
    expect(await dashed(TODAY)).toBe(false);
    expect(await dashed('2026-11-28')).toBe(true);
    expect(screen.getByTestId('legend-excuse')).toBeTruthy();
    await waitFor(() =>
      expect(
        fake.state.pending.some((p) => p.id === `${TODAY}|asr|start`),
      ).toBe(true),
    );

    // On and off again: the old record is rewritten without `stopped`.
    fireEvent.press(screen.getByLabelText('Mazeret modu'));
    fireEvent.press(screen.getByRole('switch', { name: 'Mazeret modu' }));
    await waitFor(async () => expect(await dashed(TODAY)).toBe(true));
    fireEvent.press(screen.getByRole('switch', { name: 'Mazeret modu' }));
    await waitFor(async () => expect(await dashed(TODAY)).toBe(false));
    expect(savedExcuse(backend)).toEqual([
      { from: '2026-11-27', to: '2026-11-28' },
    ]);
  });

  test('3.11.2 settings turned off on the first day leave nothing excused', async () => {
    setup([{ from: TODAY, to: TODAY, stopped: true }]);
    await screen.findByText('Kasım 2026');
    expect(await screen.findByLabelText('Mazeret modu')).toBeTruthy();
    expect(await dashed(TODAY)).toBe(false);
    expect(screen.queryByTestId('legend-excuse')).toBeNull();
  });

  test('3.11.1 settings (period still running) can be turned off to a normal today', async () => {
    const { backend } = setup([{ from: '2026-11-20', to: '2026-12-02' }]);
    await screen.findByText('Kasım 2026');
    await turnOff();
    await waitFor(async () => expect(await dashed(TODAY)).toBe(false));
    expect(await dashed('2026-11-28')).toBe(true);
    expect(await dashed('2026-11-30').catch(() => false)).toBe(false);
    expect(savedExcuse(backend)).toEqual([
      { from: '2026-11-20', to: '2026-11-28' },
    ]);
  });
});
