import { render, waitFor } from '@testing-library/react-native';
import {
  createMemoryBackend,
  createMemoryStorage,
} from '../src/infrastructure/storage/memory-storage';
import { Platform } from 'react-native';
import {
  endLiveActivity,
  publishWidgetSnapshot,
  showLiveActivity,
} from '../src/infrastructure/widget/widget';
import { AppProviders } from '../src/services/app-providers';
import { DEFAULT_SETTINGS } from '../src/domain/settings';
import { LiveActivitySync, WidgetSync } from '../src/services/widget';
import { testI18n } from './support/i18n';

jest.mock('../src/infrastructure/widget/widget', () => ({
  publishWidgetSnapshot: jest.fn(),
  showLiveActivity: jest.fn(),
  endLiveActivity: jest.fn(),
}));

const publish = publishWidgetSnapshot as jest.Mock;
// 29 November 2026, 13:00 Brussels (default location of the test backend).
const NOW = '2026-11-29T12:00:00Z';

test('the widget gets the next prayers and today’s n/5 (NK-093)', async () => {
  const backend = createMemoryBackend();
  backend.preferences.set('onboarding', { completed: true });
  backend.records.set('2026-11-29|fajr', {
    date: '2026-11-29',
    prayer: 'fajr',
    recordedAt: '2026-11-29T06:00:00.000Z',
  });
  render(
    <AppProviders
      i18n={testI18n}
      clock={() => new Date(NOW)}
      openStorage={async () => createMemoryStorage(backend)}
    >
      <WidgetSync />
    </AppProviders>,
  );
  await waitFor(() => expect(publish).toHaveBeenCalled());
  const snapshot = JSON.parse(publish.mock.calls.at(-1)[0]);
  expect(snapshot.labels).toEqual({
    app: 'Namazımı Kıldım!',
    next: 'Sonraki',
    today: 'Bugün',
    open: 'Uygulamayı aç',
  });
  expect(snapshot.days[0].recorded).toBe(1);
  const next = snapshot.prayers.find(
    (p: { at: number }) => p.at > Date.parse(NOW),
  );
  expect(next.name).toBe('İkindi');
  expect(next.time).toMatch(/^\d\d:\d\d$/);
  // Personal data stays out: no record times, only the count.
  expect(JSON.stringify(snapshot)).not.toContain('recordedAt');
});

describe('Live Activity (NK-110)', () => {
  const os = Platform.OS;
  beforeAll(() => {
    Platform.OS = 'ios';
  });
  afterAll(() => {
    Platform.OS = os;
  });
  const show = showLiveActivity as jest.Mock;
  const end = endLiveActivity as jest.Mock;

  function renderSync(backend: ReturnType<typeof createMemoryBackend>) {
    return render(
      <AppProviders
        i18n={testI18n}
        clock={() => new Date(NOW)}
        openStorage={async () => createMemoryStorage(backend)}
      >
        <LiveActivitySync />
      </AppProviders>,
    );
  }

  function withLiveActivity() {
    const backend = createMemoryBackend();
    backend.preferences.set('onboarding', { completed: true });
    backend.preferences.set('settings', {
      ...DEFAULT_SETTINGS,
      notifications: { ...DEFAULT_SETTINGS.notifications, liveActivity: true },
    });
    return backend;
  }

  test('while Öğle is open: title, line and the end of the prayer time', async () => {
    show.mockClear();
    renderSync(withLiveActivity());
    await waitFor(() => expect(show).toHaveBeenCalled());
    const content = JSON.parse(show.mock.calls.at(-1)[0]);
    expect(content).toMatchObject({
      key: '2026-11-29|dhuhr',
      title: 'Öğle Namazı',
      subtitle: 'Vaktin bitmesine',
      rtl: false,
    });
    expect(content.endsAt).toBeGreaterThan(Date.parse(NOW));
  });

  test('ends after Kıldım and stays off when not turned on', async () => {
    const backend = withLiveActivity();
    backend.records.set('2026-11-29|dhuhr', {
      date: '2026-11-29',
      prayer: 'dhuhr',
      recordedAt: '2026-11-29T12:00:00.000Z',
    });
    show.mockClear();
    end.mockClear();
    renderSync(backend);
    await waitFor(() => expect(end).toHaveBeenCalled());
    expect(show).not.toHaveBeenCalled();

    const off = createMemoryBackend();
    off.preferences.set('onboarding', { completed: true });
    show.mockClear();
    renderSync(off);
    await waitFor(() => expect(end).toHaveBeenCalled());
    expect(show).not.toHaveBeenCalled();
  });
});
