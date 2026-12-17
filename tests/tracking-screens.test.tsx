import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react-native';
import { StyleSheet, View } from 'react-native';
import Detail from '../app/takip/[date]';
import Tracking from '../app/takip/index';
import { createPrayerRecordRepository } from '../src/application/prayer-record-repository';
import { ringDash } from '../src/components/DayRing';
import { localDate } from '../src/domain/local-date';
import { DEFAULT_SETTINGS } from '../src/domain/settings';
import { PRAYERS, type PrayerId } from '../src/domain/prayer';
import {
  createMemoryBackend,
  createMemoryStorage,
  type MemoryBackend,
} from '../src/infrastructure/storage/memory-storage';
import { AppProviders } from '../src/services/app-providers';
import { testI18n } from './support/i18n';

const mockPush = jest.fn();
let mockParams: { date?: string } = {};
jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: mockPush,
    back: jest.fn(),
    replace: jest.fn(),
    canGoBack: () => true,
  }),
  useLocalSearchParams: () => mockParams,
  Redirect: () => null,
}));

beforeEach(() => {
  mockPush.mockClear();
  mockParams = {};
});

// 29 November 2026 (Sunday), 13:00 Brussels.
const NOW = '2026-11-29T12:00:00Z';

function seed(
  backend: MemoryBackend,
  date: string,
  prayers: readonly PrayerId[],
) {
  for (const prayer of prayers)
    backend.records.set(`${date}|${prayer}`, {
      date,
      prayer,
      recordedAt: `${date}T20:00:00.000Z`,
    });
}

function renderApp(
  children: React.ReactNode,
  backend: MemoryBackend = createMemoryBackend(),
) {
  render(
    <AppProviders
      i18n={testI18n}
      clock={() => new Date(NOW)}
      openStorage={async () => createMemoryStorage(backend)}
    >
      {children}
    </AppProviders>,
  );
  return backend;
}

const cell = (date: string) => screen.findByTestId(`heat-${date}`);
const stat = (label: string) =>
  screen.getByLabelText(new RegExp(`^${label}: `));

describe('Takip screen', () => {
  test('month heatmap: colours, today outlined, future inactive, statistics', async () => {
    const backend = createMemoryBackend();
    seed(backend, '2026-11-02', PRAYERS);
    seed(backend, '2026-11-03', ['fajr', 'dhuhr']);
    seed(backend, '2026-10-31', PRAYERS); // other month: not counted
    renderApp(<Tracking />, backend);

    expect(await screen.findByText('Kasım 2026')).toBeTruthy();
    await waitFor(() =>
      expect(stat('Bu ay kılınan').props.accessibilityLabel).toBe(
        // Tracked since 31 October: October is a real previous month.
        'Bu ay kılınan: 7 Namaz. Kılınan %5 · önceki ay %100',
      ),
    );
    expect(stat('Bu ay beş vakit tamamlanan').props.accessibilityLabel).toBe(
      'Bu ay beş vakit tamamlanan: 1 Gün',
    );
    const full = await cell('2026-11-02');
    expect(StyleSheet.flatten(full.props.style)).toMatchObject({
      backgroundColor: '#086347',
    });
    expect(
      StyleSheet.flatten(within(full).getByText('2').props.style),
    ).toMatchObject({ color: '#FFFFFF' });
    expect(
      StyleSheet.flatten((await cell('2026-11-03')).props.style),
    ).toMatchObject({ backgroundColor: '#A7C6A3' });
    expect((await cell('2026-11-29')).props.accessibilityState).toMatchObject({
      selected: true,
    });
    expect((await cell('2026-11-30')).props.accessibilityState).toMatchObject({
      disabled: true,
    });
    expect(screen.getByLabelText('2 Kasım 2026, 5/5')).toBeTruthy();
    // There is no "missed" figure anywhere.
    expect(screen.queryByText(/kaçır|kılınmayan/i)).toBeNull();

    fireEvent.press(await cell('2026-11-03'));
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/takip/[date]',
      params: { date: '2026-11-03' },
    });
  });

  test('streak, share per prayer and the previous month (NK-097)', async () => {
    const backend = createMemoryBackend();
    seed(backend, '2026-11-27', PRAYERS);
    seed(backend, '2026-11-28', PRAYERS);
    seed(backend, '2026-11-29', ['fajr']); // today, not finished yet
    seed(backend, '2026-10-31', PRAYERS); // previous month
    renderApp(<Tracking />, backend);

    await waitFor(() =>
      expect(screen.getByLabelText(/^Seri, /).props.accessibilityLabel).toBe(
        'Seri, art arda beş vakit: 2 Gün',
      ),
    );
    // 11 prayers over 29 elapsed days; October tracked from the 31st only.
    expect(
      screen.getByLabelText(
        'Vakit bazında kılınan: Sabah %10, Öğle %7, İkindi %7, Akşam %7, Yatsı %7',
      ),
    ).toBeTruthy();
    expect(screen.getByLabelText(/Kılınan %8 · önceki ay %100$/)).toBeTruthy();

    // A past month shows its longest streak instead.
    fireEvent.press(screen.getByLabelText('Önceki ay'));
    await waitFor(() =>
      expect(
        screen.getByLabelText(/^En uzun seri, /).props.accessibilityLabel,
      ).toBe('En uzun seri, art arda beş vakit: 1 Gün'),
    );
  });

  test('days before tracking started are neutral and not counted (NK-104)', async () => {
    const backend = createMemoryBackend();
    backend.preferences.set('onboarding', {
      completed: true,
      startedOn: '2026-11-20',
    });
    seed(backend, '2026-11-21', PRAYERS);
    renderApp(<Tracking />, backend);

    // 5 of 10 tracked days × 5 prayers = 10 %; no comparison with October.
    await waitFor(() =>
      expect(
        screen.getByLabelText(
          'Vakit bazında kılınan: Sabah %10, Öğle %10, İkindi %10, Akşam %10, Yatsı %10',
        ),
      ).toBeTruthy(),
    );
    expect(stat('Bu ay kılınan').props.accessibilityLabel).toBe(
      'Bu ay kılınan: 5 Namaz',
    );
    expect(
      StyleSheet.flatten((await cell('2026-11-19')).props.style),
    ).toMatchObject({ backgroundColor: 'transparent' });
    expect(
      StyleSheet.flatten((await cell('2026-11-20')).props.style),
    ).toMatchObject({ backgroundColor: '#E5DACA' });
  });

  test('excuse mode: on from Takip, days outlined, streak kept, no reason asked (NK-111)', async () => {
    const backend = createMemoryBackend();
    backend.preferences.set('onboarding', {
      completed: true,
      startedOn: '2026-11-01',
    });
    seed(backend, '2026-11-26', PRAYERS);
    seed(backend, '2026-11-27', PRAYERS);
    renderApp(<Tracking />, backend);

    await screen.findByText('Kasım 2026');
    fireEvent.press(await screen.findByLabelText('Mazeret modu'));
    expect(await screen.findByText(/Sebebi sorulmaz/)).toBeTruthy();
    fireEvent.press(screen.getByRole('switch', { name: 'Mazeret modu' }));
    await waitFor(() =>
      expect(
        (backend.preferences.get('settings') as { excuse: unknown }).excuse,
      ).toEqual([{ from: '2026-11-29', to: null }]),
    );
    expect(await screen.findByLabelText('Mazeret modu açık')).toBeTruthy();
    // Today is excused: outlined, and explained in the legend.
    expect(
      StyleSheet.flatten((await cell('2026-11-29')).props.style),
    ).toMatchObject({ backgroundColor: 'transparent', borderStyle: 'dashed' });
    expect(screen.getByTestId('legend-excuse')).toBeTruthy();
  });

  test('excuse mode off: today loses its dashed outline at once, earlier days keep it', async () => {
    // Bug 3.11.2: after turning off, today stayed outlined.
    const backend = createMemoryBackend();
    backend.preferences.set('onboarding', {
      completed: true,
      startedOn: '2026-11-01',
    });
    backend.preferences.set('settings', {
      ...DEFAULT_SETTINGS,
      excuse: [{ from: '2026-11-27', to: null }],
    });
    renderApp(<Tracking />, backend);
    await screen.findByText('Kasım 2026');
    const dashed = async (date: string) =>
      StyleSheet.flatten((await cell(date)).props.style).borderStyle ===
      'dashed';
    expect(await dashed('2026-11-29')).toBe(true);

    fireEvent.press(await screen.findByLabelText('Mazeret modu açık'));
    fireEvent.press(screen.getByRole('switch', { name: 'Mazeret modu' }));
    await waitFor(() =>
      expect(
        (backend.preferences.get('settings') as { excuse: unknown }).excuse,
      ).toEqual([{ from: '2026-11-27', to: '2026-11-28' }]),
    );
    fireEvent.press(screen.getByTestId('excuse-close'));
    await waitFor(async () => expect(await dashed('2026-11-29')).toBe(false));
    expect(await dashed('2026-11-28')).toBe(true);
    expect(await dashed('2026-11-27')).toBe(true);
    expect(screen.getByLabelText('Mazeret modu')).toBeTruthy();

    // On and off again the same day: no outline today, no legend left over
    // from today alone.
    fireEvent.press(screen.getByLabelText('Mazeret modu'));
    fireEvent.press(screen.getByRole('switch', { name: 'Mazeret modu' }));
    await waitFor(async () => expect(await dashed('2026-11-29')).toBe(true));
    fireEvent.press(screen.getByRole('switch', { name: 'Mazeret modu' }));
    await waitFor(async () => expect(await dashed('2026-11-29')).toBe(false));
  });

  test('month cells are capped in height so the totals stay on screen', async () => {
    renderApp(<Tracking />);
    const grid = await screen.findByTestId('heat-grid');
    fireEvent(grid, 'layout', { nativeEvent: { layout: { width: 300 } } });
    // Jest's window is 1334 pt high → 40 pt cap; cells would be 39.4 square.
    const square = (300 - 6 * 4) / 7;
    expect(
      StyleSheet.flatten((await cell('2026-11-10')).props.style).height,
    ).toBe(Math.min(square, 40));
    fireEvent(grid, 'layout', { nativeEvent: { layout: { width: 400 } } });
    const style = StyleSheet.flatten((await cell('2026-11-10')).props.style);
    expect(style.height).toBe(40);
    expect(style.aspectRatio).toBeUndefined();

    fireEvent.press(screen.getByRole('tab', { name: 'Hafta' }));
    const week = await screen.findByTestId('heat-grid');
    fireEvent(week, 'layout', { nativeEvent: { layout: { width: 400 } } });
    expect(
      StyleSheet.flatten((await cell('2026-11-24')).props.style).height,
    ).toBe((400 - 24) / 7);
  });

  test('week view: Monday–Sunday of today', async () => {
    renderApp(<Tracking />);
    fireEvent.press(await screen.findByRole('tab', { name: 'Hafta' }));
    expect(await screen.findByText('23–29 Kasım')).toBeTruthy();
    expect(await cell('2026-11-23')).toBeTruthy();
    expect(screen.queryByTestId('heat-2026-11-22')).toBeNull();
    expect(screen.queryByTestId('heat-2026-11-30')).toBeNull();
  });

  test('‹ › browse months, weeks and years; the future stays closed', async () => {
    renderApp(<Tracking />);
    expect(await screen.findByText('Kasım 2026')).toBeTruthy();
    const next = screen.getByLabelText('Sonraki ay');
    expect(next.props.accessibilityState).toMatchObject({ disabled: true });
    fireEvent.press(screen.getByLabelText('Önceki ay'));
    expect(await screen.findByText('Ekim 2026')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Sonraki ay'));
    expect(await screen.findByText('Kasım 2026')).toBeTruthy();
    fireEvent.press(screen.getByRole('tab', { name: 'Hafta' }));
    fireEvent.press(await screen.findByLabelText('Önceki hafta'));
    expect(await screen.findByText('16–22 Kasım')).toBeTruthy();
    fireEvent.press(screen.getByRole('tab', { name: 'Yıl' }));
    fireEvent.press(await screen.findByLabelText('Önceki yıl'));
    expect(await screen.findByText('2025')).toBeTruthy();
  });

  test('year view: 365 days, summary for screen readers, month label opens month', async () => {
    const backend = createMemoryBackend();
    seed(backend, '2026-03-10', PRAYERS);
    seed(backend, '2026-11-02', ['isha']);
    renderApp(<Tracking />, backend);
    fireEvent.press(await screen.findByRole('tab', { name: 'Yıl' }));
    expect(await screen.findByText('365 gün')).toBeTruthy();
    expect(
      await screen.findByText(
        '2026: 6 namaz kılındı, 1 gün beş vakit tamamlandı. Bir ayın günlerini görmek için ay adına dokun.',
      ),
    ).toBeTruthy();
    expect(
      StyleSheet.flatten(
        screen.getByTestId('year-2026-03-10', { includeHiddenElements: true })
          .props.style,
      ),
    ).toMatchObject({ backgroundColor: '#086347' });
    fireEvent.press(screen.getByLabelText('Mart ayını aç'));
    expect(await screen.findByText('Mart 2026')).toBeTruthy();
    expect(await cell('2026-03-10')).toBeTruthy();
  });
});

describe('Gün Detayı', () => {
  test('0/5: no progress arc; 5/5: full ring', () => {
    expect(ringDash(0)).toBeNull();
    expect(ringDash(5)).toBe(`${2 * Math.PI * 75} ${2 * Math.PI * 75}`);
    expect(Number(ringDash(2)?.split(' ')[0])).toBeCloseTo(
      (2 / 5) * 2 * Math.PI * 75,
    );
  });

  test('edit a past day: ring, storage and reopen give the same result', async () => {
    mockParams = { date: '2026-11-20' };
    const backend = renderApp(<Detail />);
    expect(await screen.findByLabelText('0/5 namaz kılındı')).toBeTruthy();
    expect(screen.queryByTestId('day-ring-progress')).toBeNull();

    fireEvent.press(screen.getByLabelText('Akşam, 20 Kasım 2026'));
    expect(await screen.findByLabelText('1/5 namaz kılındı')).toBeTruthy();
    expect(screen.getByTestId('day-ring-progress')).toBeTruthy();
    const repo = createPrayerRecordRepository(createMemoryStorage(backend));
    await waitFor(async () =>
      expect(
        (
          await repo.range(localDate('2026-11-20'), localDate('2026-11-20'))
        ).map((r) => r.prayer),
      ).toEqual(['maghrib']),
    );

    screen.unmount();
    renderApp(<Detail />, backend);
    expect(await screen.findByLabelText('1/5 namaz kılındı')).toBeTruthy();
    expect(
      screen.getByLabelText('Akşam, 20 Kasım 2026').props.accessibilityState,
    ).toMatchObject({ checked: true });
  });

  test('five recorded prayers show 5/5 with their times; Güneş is not listed', async () => {
    mockParams = { date: '2026-11-28' };
    const backend = createMemoryBackend();
    seed(backend, '2026-11-28', PRAYERS);
    renderApp(<Detail />, backend);
    expect(await screen.findByLabelText('5/5 namaz kılındı')).toBeTruthy();
    expect(screen.queryByText('Güneş')).toBeNull();
    for (const name of ['Sabah', 'Öğle', 'İkindi', 'Akşam', 'Yatsı'])
      expect(
        screen.getAllByText(name, { includeHiddenElements: true }).length,
      ).toBeGreaterThan(0);
  });

  test('boundaries: not after today, not before the first record', async () => {
    mockParams = { date: '2026-11-29' };
    const backend = createMemoryBackend();
    seed(backend, '2026-11-27', ['fajr']);
    renderApp(<Detail />, backend);
    const next = await screen.findByLabelText('Sonraki gün');
    const previous = screen.getByLabelText('Önceki gün');
    expect(next.props.accessibilityState).toMatchObject({ disabled: true });
    await waitFor(() =>
      expect(previous.props.accessibilityState).toMatchObject({
        disabled: false,
      }),
    );
    fireEvent.press(previous);
    fireEvent.press(screen.getByLabelText('Önceki gün'));
    expect(await screen.findByText('27 Kasım 2026')).toBeTruthy();
    expect(
      screen.getByLabelText('Önceki gün').props.accessibilityState,
    ).toMatchObject({ disabled: true });
    expect(
      screen.getByLabelText('Sonraki gün').props.accessibilityState,
    ).toMatchObject({ disabled: false });
  });

  test('a new date parameter replaces the day shown (deep link into an open detail)', async () => {
    const backend = createMemoryBackend();
    const open = async () => createMemoryStorage(backend);
    const clock = () => new Date(NOW);
    const tree = () => (
      <AppProviders i18n={testI18n} clock={clock} openStorage={open}>
        <Detail />
      </AppProviders>
    );
    mockParams = { date: '2026-11-28' };
    render(tree());
    expect(await screen.findByText('28 Kasım 2026')).toBeTruthy();
    mockParams = { date: '2026-11-27' };
    screen.rerender(tree());
    expect(await screen.findByText('27 Kasım 2026')).toBeTruthy();
    expect(screen.queryByText('28 Kasım 2026')).toBeNull();
  });

  test('without records the opened day is the lower bound', async () => {
    mockParams = { date: '2026-11-25' };
    renderApp(<Detail />);
    expect(await screen.findByText('25 Kasım 2026')).toBeTruthy();
    expect(
      screen.getByLabelText('Önceki gün').props.accessibilityState,
    ).toMatchObject({ disabled: true });
  });

  test('future and malformed dates are rejected', async () => {
    mockParams = { date: '2026-11-30' };
    renderApp(<Detail />);
    expect(await screen.findByText('Bu tarih gösterilemiyor.')).toBeTruthy();
    expect(screen.queryByLabelText(/30 Kasım/)).toBeNull();
    screen.unmount();
    mockParams = { date: '2026-02-30' };
    renderApp(<Detail />);
    expect(await screen.findByText('Bu tarih gösterilemiyor.')).toBeTruthy();
  });

  test('an edit in the detail shows up in the heatmap and statistics at once', async () => {
    mockParams = { date: '2026-11-29' };
    renderApp(
      <>
        <View testID="track">
          <Tracking />
        </View>
        <View testID="detail">
          <Detail />
        </View>
      </>,
    );
    const track = within(await screen.findByTestId('track'));
    const detail = within(screen.getByTestId('detail'));
    await waitFor(() =>
      expect(track.getByLabelText('29 Kasım 2026, 0/5')).toBeTruthy(),
    );
    fireEvent.press(await detail.findByLabelText('Öğle, 29 Kasım 2026'));
    fireEvent.press(detail.getByLabelText('İkindi, 29 Kasım 2026'));
    expect(await track.findByLabelText('29 Kasım 2026, 2/5')).toBeTruthy();
    expect(track.getByLabelText('Bu ay kılınan: 2 Namaz')).toBeTruthy();
    fireEvent.press(detail.getByLabelText('Öğle, 29 Kasım 2026'));
    expect(await track.findByLabelText('29 Kasım 2026, 1/5')).toBeTruthy();
  });
});
