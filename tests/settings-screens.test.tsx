import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';
import appJson from '../app.json';
import { StyleSheet, Text } from 'react-native';
import Home from '../app/index';
import OnboardingNotifications from '../app/onboarding/bildirimler';
import Welcome from '../app/onboarding/index';
import OnboardingLocation from '../app/onboarding/konum';
import SettingsNotifications from '../app/ayarlar/bildirimler';
import SettingsData from '../app/ayarlar/veri';
import Settings from '../app/ayarlar/index';
import SettingsLocation from '../app/ayarlar/konum';
import { EXPORT_FORMAT } from '../src/application/data-transfer';
import type { Language } from '../src/domain/settings';
import { createI18n } from '../src/i18n';
import {
  createMemoryBackend,
  createMemoryStorage,
} from '../src/infrastructure/storage/memory-storage';
import { AppProviders } from '../src/services/app-providers';
import { useApp } from '../src/services/app-context';
import { createFakeNotifications } from './support/fake-notifications';

const mockRouter = {
  push: jest.fn(),
  back: jest.fn(),
  replace: jest.fn(),
  canGoBack: () => true,
};
jest.mock('expo-router', () => {
  const { Text: MockText } = jest.requireActual('react-native');
  return {
    useRouter: () => mockRouter,
    useLocalSearchParams: () => ({}),
    Redirect: ({ href }: { href: string }) => (
      <MockText>{`redirect:${href}`}</MockText>
    ),
  };
});

// Fake platform services: a small city list and a scripted GPS result.
const mockPosition = { requestForegroundPosition: jest.fn() };
jest.mock('../src/services/cities', () => {
  const { createCityIndex } = jest.requireActual('../src/application/cities');
  const city = (
    name: string,
    countryCode: string,
    latitude: number,
    longitude: number,
    timeZone: string,
    rank: number,
  ) => ({
    name,
    aliases: [],
    countryCode,
    region: '',
    latitude,
    longitude,
    timeZone,
    rank,
  });
  const index = createCityIndex([
    city('Gent', 'BE', 51.05, 3.72, 'Europe/Brussels', 0),
    city('Istanbul', 'TR', 41.01, 28.97, 'Europe/Istanbul', 1),
    city('Genk', 'BE', 50.97, 5.5, 'Europe/Brussels', 2),
  ]);
  const names: Record<string, string> = { BE: 'Belçika', TR: 'Türkiye' };
  return {
    cityCatalog: {
      load: async () => index,
      countryName: (cc: string) => names[cc] ?? cc,
    },
    deviceLocation: {
      requestForegroundPosition: (...a: unknown[]) =>
        mockPosition.requestForegroundPosition(...a),
    },
  };
});

// No native version (as on the web), so the real app.json version is shown,
// as expo-constants embeds it in a build.
jest.mock('expo-application', () => ({ nativeApplicationVersion: null }));
jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: jest.requireActual('../app.json').expo },
}));

const mockFiles = { share: jest.fn(), pick: jest.fn() };
jest.mock('../src/services/file-transfer', () => ({
  fileTransfer: {
    share: (...args: unknown[]) => mockFiles.share(...args),
    pick: (...args: unknown[]) => mockFiles.pick(...args),
  },
}));

beforeEach(() => {
  jest.clearAllMocks();
});

const NOW = '2026-11-29T12:00:00Z';

function renderWith(
  children: React.ReactNode,
  backend = createMemoryBackend(),
  language: Language = 'tr',
) {
  const i18n = createI18n(language, () => undefined);
  const notifications = createFakeNotifications();
  const view = render(
    <AppProviders
      i18n={i18n}
      notifications={notifications.port}
      clock={() => new Date(NOW)}
      openStorage={async () => createMemoryStorage(backend)}
    >
      {children}
    </AppProviders>,
  );
  return { backend, i18n, view, notifications: notifications.state };
}

function Probe() {
  const app = useApp();
  return (
    <Text testID="probe">
      {app.status === 'ready'
        ? JSON.stringify({ onboarded: app.onboarded, settings: app.settings })
        : 'loading'}
    </Text>
  );
}
const probe = () =>
  JSON.parse(screen.getByTestId('probe').props.children as string);

describe('onboarding (NK-044, NK-050)', () => {
  test('a fresh install opens onboarding; a finished one does not', async () => {
    const backend = createMemoryBackend();
    renderWith(<Home />, backend);
    expect(await screen.findByText('redirect:/onboarding')).toBeTruthy();
    screen.unmount();
    backend.preferences.set('onboarding', { completed: true });
    renderWith(<Home />, backend);
    expect(await screen.findByText('Bugün')).toBeTruthy();
    expect(screen.queryByText('redirect:/onboarding')).toBeNull();
  });

  test('welcome: stepper 1/3, texts, language cards and Devam et', async () => {
    renderWith(<Welcome />);
    expect(await screen.findByText('Namazımı Kıldım!')).toBeTruthy();
    expect(screen.getByText('Vaktini bil, ibadetini takip et.')).toBeTruthy();
    expect(screen.getByText('Üyelik yok. Verilerin sana ait.')).toBeTruthy();
    expect(screen.getByLabelText('1. Dil').props.accessibilityState).toEqual({
      selected: true,
    });
    expect(screen.getByLabelText('Onay işaretli namaz saati')).toBeTruthy();
    const cards = screen.getAllByRole('radio');
    expect(cards.map((c) => c.props.accessibilityLabel)).toEqual([
      'Türkçe',
      'English',
      'Nederlands',
      'Français',
      'Deutsch',
      'العربية',
      'Italiano',
      'Español',
    ]);
    expect(screen.getByLabelText('Türkçe').props.accessibilityState).toEqual({
      checked: true,
    });
    fireEvent.press(screen.getByText('Devam et →'));
    expect(mockRouter.push).toHaveBeenCalledWith('/onboarding/konum');
  });

  test('language choice applies at once and is saved (NK-045)', async () => {
    const { backend, i18n } = renderWith(<Welcome />);
    fireEvent.press(await screen.findByLabelText('Nederlands'));
    expect(await screen.findByText('Doorgaan →')).toBeTruthy();
    expect(i18n.language).toBe('nl');
    await waitFor(() =>
      expect(
        (backend.preferences.get('settings') as { language: string }).language,
      ).toBe('nl'),
    );
    expect(
      screen.getByLabelText('Nederlands').props.accessibilityState,
    ).toEqual({ checked: true });
  });

  test('language cards share one width with the primary button', async () => {
    renderWith(<Welcome />);
    const card = await screen.findByLabelText('English');
    const style = StyleSheet.flatten(card.props.style);
    expect(style.width).toBeUndefined(); // stretches like the button and search field
    expect(style.minHeight).toBeGreaterThanOrEqual(48);
  });

  test('finishing step 3 completes onboarding; skipping also turns reminders off', async () => {
    const backend = createMemoryBackend();
    const { notifications } = renderWith(
      <>
        <OnboardingNotifications />
        <Probe />
      </>,
      backend,
    );
    expect(await screen.findByLabelText('3. Başla')).toBeTruthy();
    fireEvent.press(screen.getByText('Hazırım →'));
    await waitFor(() =>
      expect(backend.preferences.get('onboarding')).toEqual({
        completed: true,
        // Tracking starts the day onboarding is finished (NK-104).
        startedOn: '2026-11-29',
      }),
    );
    expect(mockRouter.replace).toHaveBeenCalledWith('/');
    expect(probe().settings.notifications.enabled).toBe(true);
    // The system permission is asked right then (NK-052).
    expect(notifications.requests).toBe(1);

    screen.unmount();
    const skipped = createMemoryBackend();
    const second = renderWith(
      <>
        <OnboardingNotifications />
        <Probe />
      </>,
      skipped,
    );
    fireEvent.press(await screen.findByText('Şimdilik atla'));
    await waitFor(() =>
      expect(skipped.preferences.get('onboarding')).toEqual({
        completed: true,
        startedOn: '2026-11-29',
      }),
    );
    expect(probe().settings.notifications.enabled).toBe(false);
    // Skipping does not ask.
    expect(second.notifications.requests).toBe(0);
  });

  test('an unfinished onboarding is shown again', async () => {
    const backend = createMemoryBackend();
    renderWith(<Welcome />, backend);
    fireEvent.press(await screen.findByLabelText('English'));
    await waitFor(() =>
      expect(backend.preferences.get('settings')).toBeTruthy(),
    );
    screen.unmount();
    renderWith(<Home />, backend, 'en');
    expect(await screen.findByText('redirect:/onboarding')).toBeTruthy();
  });

  test('changes from Ayarlar do not restart onboarding', async () => {
    const backend = createMemoryBackend();
    backend.preferences.set('onboarding', { completed: true });
    renderWith(<SettingsLocation />, backend);
    fireEvent.changeText(
      await screen.findByLabelText('Şehir veya ülke ara'),
      'Istanbul',
    );
    fireEvent.press(await screen.findByLabelText('Istanbul, Türkiye, Türkiye'));
    await waitFor(() =>
      expect(
        (backend.preferences.get('settings') as { timeZone: string }).timeZone,
      ).toBe('Europe/Istanbul'),
    );
    expect(backend.preferences.get('onboarding')).toEqual({ completed: true });
  });
});

describe('location (NK-046)', () => {
  test('onboarding mode: no preset city; Devam et only after a choice', async () => {
    const { backend } = renderWith(<OnboardingLocation />);
    expect(await screen.findByLabelText('2. Konum')).toBeTruthy();
    expect(
      screen.getByLabelText('Konumumu kullan, GPS ile otomatik belirle'),
    ).toBeTruthy();
    // Only the GPS card: no Evergem or other ready-made options.
    expect(screen.queryAllByRole('radio')).toHaveLength(0);
    expect(screen.queryByText(/Evergem/)).toBeNull();
    expect(screen.queryByText('Tamam')).toBeNull();
    const next = screen.getByRole('button', { name: 'Devam et →' });
    expect(next.props.accessibilityState).toMatchObject({ disabled: true });
    fireEvent.press(next);
    expect(mockRouter.push).not.toHaveBeenCalled();

    fireEvent.changeText(screen.getByLabelText('Şehir veya ülke ara'), 'gent');
    fireEvent.press(await screen.findByLabelText('Gent, Belçika, Belçika'));
    expect(
      await screen.findByLabelText('Gent, Belçika, Seçili konum'),
    ).toBeTruthy();
    await waitFor(() =>
      expect(backend.preferences.get('settings')).toMatchObject({
        location: { name: 'Gent, Belçika' },
      }),
    );
    fireEvent.press(screen.getByRole('button', { name: 'Devam et →' }));
    expect(mockRouter.push).toHaveBeenCalledWith('/onboarding/bildirimler');
  });

  test('settings mode: back header "Konum", no Tamam and no stepper (NK-106)', async () => {
    renderWith(<SettingsLocation />);
    expect(await screen.findByRole('header', { name: 'Konum' })).toBeTruthy();
    expect(await screen.findByTestId('current-location')).toBeTruthy();
    expect(screen.queryByText('Tamam')).toBeNull();
    expect(screen.queryByLabelText('2. Konum')).toBeNull();
    fireEvent.press(screen.getByLabelText('Geri'));
    expect(mockRouter.back).toHaveBeenCalled();
  });

  test('search: short, empty result, select city (16 px input)', async () => {
    const { backend } = renderWith(<SettingsLocation />);
    const input = await screen.findByLabelText('Şehir veya ülke ara');
    expect(
      StyleSheet.flatten(input.props.style).fontSize,
    ).toBeGreaterThanOrEqual(16);
    fireEvent.changeText(input, 'g');
    expect(
      await screen.findByText('Aramak için en az 2 harf yaz.'),
    ).toBeTruthy();
    fireEvent.changeText(input, 'zzz');
    expect(
      await screen.findByText('“zzz” için sonuç bulunamadı.'),
    ).toBeTruthy();
    fireEvent.changeText(input, 'gen');
    fireEvent.press(await screen.findByLabelText('Genk, Belçika, Belçika'));
    await waitFor(() =>
      expect(backend.preferences.get('settings')).toMatchObject({
        location: { name: 'Genk, Belçika', countryCode: 'BE' },
        autoLocation: false,
      }),
    );
    expect(
      await screen.findByLabelText('Genk, Belçika, Seçili konum'),
    ).toBeTruthy();
  });

  test('GPS granted picks the nearest city; denial keeps the location and explains', async () => {
    mockPosition.requestForegroundPosition.mockResolvedValueOnce({
      status: 'granted',
      latitude: 51.06,
      longitude: 3.7,
    });
    const { backend } = renderWith(<OnboardingLocation />);
    fireEvent.press(
      await screen.findByLabelText('Konumumu kullan, GPS ile otomatik belirle'),
    );
    expect(
      await screen.findByLabelText('Gent, Belçika, Yakındaki şehir'),
    ).toBeTruthy();
    expect(backend.preferences.get('settings')).toMatchObject({
      autoLocation: true,
    });

    mockPosition.requestForegroundPosition.mockResolvedValueOnce({
      status: 'denied',
      canAskAgain: true,
    });
    fireEvent.press(
      screen.getByLabelText('Konumumu kullan, GPS ile otomatik belirle'),
    );
    expect(
      await screen.findByText(
        'Konum izni verilmedi. Şehrini aşağıdan seçebilirsin.',
      ),
    ).toBeTruthy();
    expect(
      await screen.findByLabelText('Gent, Belçika, Seçili konum'),
    ).toBeTruthy();

    mockPosition.requestForegroundPosition.mockResolvedValueOnce({
      status: 'denied',
      canAskAgain: false,
    });
    fireEvent.press(
      screen.getByLabelText('Konumumu kullan, GPS ile otomatik belirle'),
    );
    expect(await screen.findByText('Cihaz ayarlarını aç')).toBeTruthy();
  });
});

describe('notifications (NK-047)', () => {
  test('preferences are saved; settings mode has a plain header, no Tamam, stepper or skip', async () => {
    const backend = createMemoryBackend();
    renderWith(<SettingsNotifications />, backend);
    expect(await screen.findByText('Bildirimler')).toBeTruthy();
    // Big bell heading only in onboarding (NK-096); saved at once (NK-095).
    expect(screen.queryByText('Vaktini hatırlatalım.')).toBeNull();
    expect(screen.queryByText('Tamam')).toBeNull();
    expect(screen.queryByText('Şimdilik atla')).toBeNull();
    expect(screen.queryByLabelText('3. Başla')).toBeNull();
    fireEvent.press(screen.getByLabelText('Yatsı bildirimi'));
    fireEvent.press(screen.getByLabelText('Bildirim zamanı: Vakit girdiğinde'));
    fireEvent.press(await screen.findByLabelText('15 dakika önce'));
    fireEvent.press(screen.getByLabelText('Vakit bitmeden hatırlat'));
    fireEvent.press(screen.getByLabelText('Bildirim sesi: Hafif ses'));
    fireEvent.press(await screen.findByLabelText('Sessiz'));
    await waitFor(() =>
      expect(backend.preferences.get('settings')).toMatchObject({
        notifications: {
          enabled: true,
          prayers: { isha: false, fajr: true },
          leadMinutes: 15,
          sound: 'silent',
          endReminder: true,
        },
      }),
    );
    fireEvent.press(screen.getByRole('switch', { name: 'Namaz bildirimleri' }));
    await waitFor(() =>
      expect(backend.preferences.get('settings')).toMatchObject({
        notifications: { enabled: false },
      }),
    );
    await waitFor(() =>
      expect(
        screen.queryByText('Bildirim zamanı'.toLocaleUpperCase('tr')),
      ).toBeNull(),
    );
  });
});

describe('Ayarlar (NK-048, NK-051)', () => {
  test('menu: one row per group with its current value; real version', async () => {
    renderWith(<Settings />);
    expect(
      await screen.findByLabelText('Konum, Evergem, Belçika'),
    ).toBeTruthy();
    // Short settings are chosen on the menu itself (NK-106).
    expect(screen.getByLabelText('Hesaplama yöntemi: Diyanet')).toBeTruthy();
    expect(
      screen.getByLabelText('İkindi hesaplaması: Maliki/Şafii/Hanbeli'),
    ).toBeTruthy();
    expect(screen.getByLabelText('Bildirimler, Açık')).toBeTruthy();
    expect(screen.getByLabelText('Uygulama dili: Türkçe')).toBeTruthy();
    expect(screen.getByLabelText('Saat biçimi: 24 saat')).toBeTruthy();
    expect(screen.getByLabelText('Görünüm: Sistem')).toBeTruthy();
    expect(
      screen.getByLabelText('Veri ve gizlilik, Gizlilik politikası'),
    ).toBeTruthy();
    expect(screen.getByLabelText('Otomatik konum')).toBeTruthy();
    expect(screen.getByText(`Sürüm ${appJson.expo.version}`)).toBeTruthy();
    expect(screen.queryByText(/Prototip/)).toBeNull();
  });

  test('menu rows open their screens; back returns', async () => {
    renderWith(<Settings />);
    fireEvent.press(await screen.findByLabelText('Konum, Evergem, Belçika'));
    expect(mockRouter.push).toHaveBeenCalledWith('/ayarlar/konum');
    fireEvent.press(screen.getByLabelText('Bildirimler, Açık'));
    expect(mockRouter.push).toHaveBeenCalledWith('/ayarlar/bildirimler');
    fireEvent.press(
      screen.getByLabelText('Veri ve gizlilik, Gizlilik politikası'),
    );
    expect(mockRouter.push).toHaveBeenCalledWith('/ayarlar/veri');
    fireEvent.press(screen.getByLabelText('Geri'));
    expect(mockRouter.back).toHaveBeenCalled();
  });

  test('method and asr are saved at once on the menu (NK-106)', async () => {
    const backend = createMemoryBackend();
    renderWith(<Settings />, backend);
    fireEvent.press(await screen.findByLabelText('Hesaplama yöntemi: Diyanet'));
    fireEvent.press(await screen.findByLabelText('ISNA'));
    fireEvent.press(
      await screen.findByLabelText('İkindi hesaplaması: Maliki/Şafii/Hanbeli'),
    );
    fireEvent.press(await screen.findByLabelText('Hanefi'));
    await waitFor(() =>
      expect(backend.preferences.get('settings')).toMatchObject({
        method: 'isna',
        asrSchool: 'hanafi',
      }),
    );
    // Saved at once; the back arrow returns (NK-095).
    expect(screen.queryByText('Tamam')).toBeNull();
  });

  test('12/24 h, appearance and language are saved; onboarding stays done', async () => {
    const backend = createMemoryBackend();
    backend.preferences.set('onboarding', { completed: true });
    renderWith(<Settings />, backend);
    fireEvent.press(await screen.findByLabelText('Saat biçimi: 24 saat'));
    fireEvent.press(await screen.findByLabelText('12 saat'));
    await waitFor(() =>
      expect(backend.preferences.get('settings')).toMatchObject({
        timeFormat: '12h',
      }),
    );
    fireEvent.press(screen.getByLabelText('Görünüm: Sistem'));
    fireEvent.press(await screen.findByLabelText('Koyu'));
    await waitFor(() =>
      expect(backend.preferences.get('settings')).toMatchObject({
        theme: 'dark',
      }),
    );
    fireEvent.press(screen.getByLabelText('Uygulama dili: Türkçe'));
    fireEvent.press(await screen.findByLabelText('Deutsch'));
    expect(await screen.findByText('Einstellungen')).toBeTruthy();
    expect(backend.preferences.get('onboarding')).toEqual({ completed: true });
    // No "Tüm verileri sil" on the menu (NK-095).
    expect(screen.queryByText('Fertig')).toBeNull();
    expect(screen.queryByText('Alle Daten löschen')).toBeNull();
  });

  test('Tüm verileri sil: 5-second countdown, cancel keeps everything', async () => {
    const backend = createMemoryBackend();
    backend.preferences.set('onboarding', { completed: true });
    backend.records.set('2026-11-28|fajr', {
      date: '2026-11-28',
      prayer: 'fajr',
      recordedAt: '2026-11-28T06:30:00.000Z',
    });
    renderWith(<SettingsData />, backend);
    const action = await screen.findByText('Tüm verileri sil');
    jest.useFakeTimers();
    try {
      fireEvent.press(action);
      expect(screen.getByText('Tüm veriler silinsin mi?')).toBeTruthy();
      const button = screen.getByRole('button', { name: 'Sil (5)' });
      expect(button.props.accessibilityState).toMatchObject({ disabled: true });
      fireEvent.press(button);
      act(() => jest.advanceTimersByTime(4000));
      expect(screen.getByText('Sil (1)')).toBeTruthy();
      fireEvent.press(screen.getByText('Vazgeç'));
    } finally {
      jest.useRealTimers();
    }
    expect(backend.records.size).toBe(1);
    expect(backend.preferences.get('onboarding')).toEqual({ completed: true });
  });

  test('Tüm verileri sil: after 5 seconds everything is deleted and onboarding opens', async () => {
    const backend = createMemoryBackend();
    backend.preferences.set('onboarding', { completed: true });
    backend.preferences.set('settings', { timeFormat: '12h' });
    backend.records.set('2026-11-28|fajr', {
      date: '2026-11-28',
      prayer: 'fajr',
      recordedAt: '2026-11-28T06:30:00.000Z',
    });
    renderWith(<SettingsData />, backend);
    const action = await screen.findByText('Tüm verileri sil');
    jest.useFakeTimers();
    try {
      fireEvent.press(action);
      act(() => jest.advanceTimersByTime(5000));
    } finally {
      jest.useRealTimers();
    }
    const button = screen.getByRole('button', { name: 'Sil' });
    expect(button.props.accessibilityState).toMatchObject({ disabled: false });
    fireEvent.press(button);
    await waitFor(() =>
      expect(mockRouter.replace).toHaveBeenCalledWith('/onboarding'),
    );
    expect(backend.records.size).toBe(0);
    expect(backend.preferences.size).toBe(0);
  });

  test('labels over the grid selects take one line (NK-106)', async () => {
    renderWith(<Settings />);
    const label = await screen.findByText('Hesaplama yöntemi', {
      includeHiddenElements: true,
    });
    expect(label.props.numberOfLines).toBe(1);
  });

  test('export: versioned JSON with settings and records, through the share sheet', async () => {
    const backend = createMemoryBackend();
    backend.records.set('2026-11-28|fajr', {
      date: '2026-11-28',
      prayer: 'fajr',
      recordedAt: '2026-11-28T06:30:00.000Z',
    });
    renderWith(<SettingsData />, backend);
    fireEvent.press(
      await screen.findByLabelText(
        'Verileri dışa aktar, Yedek dosyası (JSON) kaydet veya paylaş',
      ),
    );
    await waitFor(() => expect(mockFiles.share).toHaveBeenCalled());
    const [name, text] = mockFiles.share.mock.calls[0];
    expect(name).toBe('namazimi-kildim-2026-11-29.json');
    const file = JSON.parse(text);
    expect(file).toMatchObject({
      format: EXPORT_FORMAT,
      version: 1,
      exportedAt: NOW.replace('Z', '.000Z'),
    });
    expect(file.records).toEqual([
      {
        date: '2026-11-28',
        prayer: 'fajr',
        recordedAt: '2026-11-28T06:30:00.000Z',
      },
    ]);
    expect(file.settings.location.name).toBe('Evergem, Belçika');
  });

  test('import: confirm, merge without duplicates, report', async () => {
    const backend = createMemoryBackend();
    backend.records.set('2026-11-28|fajr', {
      date: '2026-11-28',
      prayer: 'fajr',
      recordedAt: '2026-11-28T06:30:00.000Z',
    });
    mockFiles.pick.mockResolvedValueOnce(
      JSON.stringify({
        format: EXPORT_FORMAT,
        version: 1,
        exportedAt: NOW,
        settings: { language: 'tr', timeFormat: '12h' },
        records: [
          {
            date: '2026-11-28',
            prayer: 'fajr',
            recordedAt: '2026-11-28T06:31:00.000Z',
          },
          {
            date: '2026-11-27',
            prayer: 'isha',
            recordedAt: '2026-11-27T20:00:00.000Z',
          },
          {
            date: '2026-12-01',
            prayer: 'isha',
            recordedAt: '2026-11-27T20:00:00.000Z',
          },
          { date: 'nope' },
        ],
      }),
    );
    renderWith(<SettingsData />, backend);
    fireEvent.press(
      await screen.findByLabelText(
        'Verileri içe aktar, Bir yedek dosyasından geri yükle',
      ),
    );
    expect(await screen.findByText(/Dosyada 3 kayıt bulundu/)).toBeTruthy();
    fireEvent.press(screen.getByText('İçe aktar'));
    expect(
      await screen.findByText('1 kayıt eklendi, 1 zaten vardı, 2 atlandı.'),
    ).toBeTruthy();
    expect([...backend.records.keys()].sort()).toEqual([
      '2026-11-27|isha',
      '2026-11-28|fajr',
    ]);
    expect(
      (backend.records.get('2026-11-28|fajr') as { recordedAt: string })
        .recordedAt,
    ).toBe('2026-11-28T06:30:00.000Z');
    expect(backend.preferences.get('settings')).toMatchObject({
      timeFormat: '12h',
    });
  });

  test('import: wrong file and cancel are handled without changes', async () => {
    const backend = createMemoryBackend();
    renderWith(<SettingsData />, backend);
    mockFiles.pick.mockResolvedValueOnce('{"hello":1}');
    fireEvent.press(
      await screen.findByLabelText(
        'Verileri içe aktar, Bir yedek dosyasından geri yükle',
      ),
    );
    expect(
      await screen.findByText('Bu dosya bir Namazımı Kıldım! yedeği değil.'),
    ).toBeTruthy();
    mockFiles.pick.mockResolvedValueOnce('not json');
    fireEvent.press(
      screen.getByLabelText(
        'Verileri içe aktar, Bir yedek dosyasından geri yükle',
      ),
    );
    expect(await screen.findByText('Bu dosya okunamadı.')).toBeTruthy();
    mockFiles.pick.mockResolvedValueOnce(null);
    fireEvent.press(
      screen.getByLabelText(
        'Verileri içe aktar, Bir yedek dosyasından geri yükle',
      ),
    );
    await waitFor(() =>
      expect(screen.queryByText('Bu dosya okunamadı.')).toBeNull(),
    );
    expect(backend.records.size).toBe(0);
    expect(backend.preferences.get('settings')).toBeUndefined();
  });

  test('privacy text: data only on this device, no account', async () => {
    renderWith(<SettingsData />);
    expect(
      await screen.findByText(
        /Üyelik gerekmez; verilerin yalnızca bu cihazda saklanır/,
      ),
    ).toBeTruthy();
  });
});
