import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';
import { Platform } from 'react-native';
import Home from '../app/index';
import OnboardingNotifications from '../app/onboarding/bildirimler';
import SettingsNotifications from '../app/ayarlar/bildirimler';
import SettingsData from '../app/ayarlar/veri';
import SettingsGeneral from '../app/ayarlar/genel';
import {
  syncReminders,
  type NotificationPort,
} from '../src/application/reminders';
import { createPrayerSchedule } from '../src/application/prayer-schedule';
import { localDate } from '../src/domain/local-date';
import {
  DEFAULT_SETTINGS,
  type Settings as AppSettings,
} from '../src/domain/settings';
import { createI18n } from '../src/i18n';
import {
  createMemoryBackend,
  createMemoryStorage,
  type MemoryBackend,
} from '../src/infrastructure/storage/memory-storage';
import { AppProviders } from '../src/services/app-providers';
import { createFakeNotifications } from './support/fake-notifications';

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

// 13:00 Brussels: Öğle is active.
const NOW = '2026-11-29T12:00:00Z';
const schedule = createPrayerSchedule(DEFAULT_SETTINGS);
const today = localDate('2026-11-29');

function setup(
  options: {
    permission?: Parameters<typeof createFakeNotifications>[0];
    settings?: Partial<AppSettings>;
    onboarded?: boolean;
    language?: 'tr' | 'en';
  } = {},
) {
  const backend: MemoryBackend = createMemoryBackend();
  if (options.onboarded !== false)
    backend.preferences.set('onboarding', { completed: true });
  backend.preferences.set('settings', {
    ...DEFAULT_SETTINGS,
    ...options.settings,
  });
  const fake = createFakeNotifications(options.permission ?? 'granted');
  const i18n = createI18n(options.language ?? 'tr', () => undefined);
  return { backend, fake, i18n };
}

function renderApp(env: ReturnType<typeof setup>, children: React.ReactNode) {
  render(
    <AppProviders
      i18n={env.i18n}
      clock={() => new Date(NOW)}
      openStorage={async () => createMemoryStorage(env.backend)}
      notifications={env.fake.port}
    >
      {children}
    </AppProviders>,
  );
}

const ids = (env: ReturnType<typeof setup>) =>
  env.fake.state.pending.map((p) => p.id);

describe('syncReminders', () => {
  const base = {
    now: new Date(NOW),
    today,
    day: (d: typeof today) => schedule.day(d),
    recorded: () => new Set<never>(),
    text: () => ({ title: 't', body: 'b' }),
  };
  test('off: everything pending is removed', async () => {
    const { port, state } = createFakeNotifications('granted');
    state.pending = [
      { id: 'x', at: new Date(), title: '', body: '', sound: 'soft' },
    ];
    const result = await syncReminders({
      ...base,
      port,
      settings: { ...DEFAULT_SETTINGS.notifications, enabled: false },
    });
    expect(result).toEqual({ status: 'cleared', reason: 'off' });
    expect(state.pending).toEqual([]);
  });
  test.each(['undetermined', 'denied', 'blocked'] as const)(
    'without permission (%s): nothing is planned',
    async (p) => {
      const { port, state } = createFakeNotifications(p);
      const result = await syncReminders({
        ...base,
        port,
        settings: DEFAULT_SETTINGS.notifications,
      });
      expect(result).toEqual({ status: 'cleared', reason: p });
      expect(state.pending).toEqual([]);
    },
  );
  test('web: nothing is touched', async () => {
    const port: NotificationPort = {
      ...createFakeNotifications().port,
      permission: async () => 'unsupported',
      replaceAll: jest.fn(),
    };
    expect(
      await syncReminders({
        ...base,
        port,
        settings: DEFAULT_SETTINGS.notifications,
      }),
    ).toEqual({ status: 'cleared', reason: 'unsupported' });
    expect(port.replaceAll).not.toHaveBeenCalled();
  });
  test('granted: planned with the chosen sound', async () => {
    const { port, state } = createFakeNotifications('granted');
    const result = await syncReminders({
      ...base,
      port,
      settings: { ...DEFAULT_SETTINGS.notifications, sound: 'silent' },
    });
    expect(result).toMatchObject({ status: 'scheduled' });
    expect(state.pending.length).toBeGreaterThan(0);
    expect(state.pending.every((p) => p.sound === 'silent')).toBe(true);
  });
});

describe('RemindersProvider', () => {
  test('plans on app start with translated titles; nothing before onboarding', async () => {
    const env = setup();
    renderApp(env, <Home />);
    await waitFor(() =>
      expect(env.fake.state.pending.length).toBeGreaterThan(0),
    );
    const asr = env.fake.state.pending.find(
      (p) => p.id === '2026-11-29|asr|start',
    )!;
    expect(asr.title).toBe('İkindi vakti girdi');
    expect(asr.body).toBe('Hayırlı namazlar.');
    expect(asr.at).toEqual(schedule.day(today).asr);
    // Öğle already began: no start reminder for it today.
    expect(ids(env)).not.toContain('2026-11-29|dhuhr|start');

    screen.unmount();
    const fresh = setup({ onboarded: false });
    renderApp(fresh, <Home />);
    await new Promise((r) => setTimeout(r, 700));
    // Before onboarding nothing is planned; anything left is cleared
    // (also after "Tüm verileri sil").
    expect(fresh.fake.state.pending).toEqual([]);
    expect(fresh.fake.state.replaceCalls).toBeLessThanOrEqual(1);
  });

  test('after "Tüm verileri sil" no reminder stays scheduled', async () => {
    const env = setup();
    renderApp(env, <SettingsData />);
    await waitFor(() =>
      expect(env.fake.state.pending.length).toBeGreaterThan(0),
    );
    const action = await screen.findByText('Tüm verileri sil');
    jest.useFakeTimers();
    try {
      fireEvent.press(action);
      act(() => jest.advanceTimersByTime(5000));
    } finally {
      jest.useRealTimers();
    }
    fireEvent.press(screen.getByRole('button', { name: 'Sil' }));
    await waitFor(() => expect(env.fake.state.pending).toEqual([]));
    expect(env.backend.records.size).toBe(0);
  });

  test('Kıldım removes the end reminder of that prayer; undo plans it again (NK-056)', async () => {
    const env = setup({
      settings: {
        notifications: { ...DEFAULT_SETTINGS.notifications, endReminder: true },
      },
    });
    renderApp(env, <Home />);
    await waitFor(() => expect(ids(env)).toContain('2026-11-29|dhuhr|end'));
    const end = env.fake.state.pending.find(
      (p) => p.id === '2026-11-29|dhuhr|end',
    )!;
    expect(end.title).toBe('Öğle vaktinin çıkmasına 15 dakika kaldı');
    expect(end.at.getTime()).toBe(
      schedule.day(today).asr!.getTime() - 15 * 60_000,
    );

    fireEvent.press(await screen.findByText('✓ Kıldım'));
    await waitFor(() => expect(ids(env)).not.toContain('2026-11-29|dhuhr|end'));
    expect(ids(env)).toContain('2026-11-29|asr|end');

    fireEvent.press(screen.getByLabelText('Öğle, 29 Kasım 2026'));
    await waitFor(() => expect(ids(env)).toContain('2026-11-29|dhuhr|end'));
  });

  test('a lead time and language change re-plan at once', async () => {
    const env = setup();
    renderApp(env, <SettingsGeneral />);
    await waitFor(() => expect(ids(env)).toContain('2026-11-29|asr|start'));
    fireEvent.press(await screen.findByLabelText('Uygulama dili: Türkçe'));
    fireEvent.press(await screen.findByLabelText('English'));
    await waitFor(() =>
      expect(
        env.fake.state.pending.find((p) => p.id === '2026-11-29|asr|start')
          ?.title,
      ).toBe('It is time for Asr'),
    );
  });

  test('turning reminders off clears them; on asks for the permission', async () => {
    const env = setup({ permission: 'undetermined' });
    renderApp(env, <SettingsNotifications />);
    expect(
      await screen.findByLabelText(
        'Bildirim izni, Henüz verilmedi. İzin vermek için dokun.',
      ),
    ).toBeTruthy();
    expect(env.fake.state.pending).toEqual([]);
    fireEvent.press(
      screen.getByLabelText(
        'Bildirim izni, Henüz verilmedi. İzin vermek için dokun.',
      ),
    );
    await waitFor(() => expect(env.fake.state.requests).toBe(1));
    expect(await screen.findByText('Verildi')).toBeTruthy();
    await waitFor(() =>
      expect(env.fake.state.pending.length).toBeGreaterThan(0),
    );

    fireEvent.press(screen.getByRole('switch', { name: 'Namaz bildirimleri' }));
    await waitFor(() => expect(env.fake.state.pending).toEqual([]));
  });

  test('turning reminders on in Ayarlar asks for the permission', async () => {
    const env = setup({
      permission: 'undetermined',
      settings: {
        notifications: { ...DEFAULT_SETTINGS.notifications, enabled: false },
      },
    });
    renderApp(env, <SettingsNotifications />);
    fireEvent.press(
      await screen.findByRole('switch', { name: 'Namaz bildirimleri' }),
    );
    await waitFor(() => expect(env.fake.state.requests).toBe(1));
  });

  test('onboarding step 3 shows no permission state before the question', async () => {
    const env = setup({ permission: 'denied', onboarded: false });
    renderApp(env, <OnboardingNotifications />);
    expect(await screen.findByText('Hazırım →')).toBeTruthy();
    expect(screen.queryByText('Bildirim izni')).toBeNull();
    screen.unmount();
    renderApp(setup({ permission: 'denied' }), <SettingsNotifications />);
    expect(
      await screen.findByLabelText(
        'Bildirim izni, Verilmedi. Tekrar sormak için dokun.',
      ),
    ).toBeTruthy();
  });

  test('blocked permission points to the device settings', async () => {
    const env = setup({ permission: 'blocked' });
    renderApp(env, <SettingsNotifications />);
    fireEvent.press(
      await screen.findByLabelText(
        'Bildirim izni, Kapalı. Cihaz ayarlarından açmak için dokun.',
      ),
    );
    await waitFor(() => expect(env.fake.state.openedSettings).toBe(1));
    expect(env.fake.state.requests).toBe(0);
  });

  test('web: explains that reminders only work in the app', async () => {
    const env = setup();
    env.fake.port.permission = async () => 'unsupported';
    renderApp(env, <SettingsNotifications />);
    expect(
      await screen.findByText(
        'Hatırlatmalar yalnızca iOS ve Android uygulamasında çalışır; tarayıcıda bildirim gönderilmez.',
      ),
    ).toBeTruthy();
  });

  test('Android: exact alarm off is shown and opens the system screen', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    const env = setup();
    env.fake.state.exact = 'denied';
    renderApp(env, <SettingsNotifications />);
    const row = await screen.findByLabelText(
      'Tam zamanında hatırlatma, Kapalı: hatırlatmalar birkaç dakika gecikebilir. Açmak için dokun.',
    );
    fireEvent.press(row);
    await waitFor(() => expect(env.fake.state.openedExact).toBe(1));
    jest.restoreAllMocks();
  });
});
