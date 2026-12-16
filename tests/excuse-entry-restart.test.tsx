import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';
import { Pressable, Text } from 'react-native';
import { ExcuseEntry } from '../src/components/ExcuseEntry';
import { localDate } from '../src/domain/local-date';
import { DEFAULT_SETTINGS } from '../src/domain/settings';
import { createI18n } from '../src/i18n';
import {
  createMemoryBackend,
  createMemoryStorage,
  type MemoryBackend,
} from '../src/infrastructure/storage/memory-storage';
import { AppProviders } from '../src/services/app-providers';
import { useApp } from '../src/services/app-context';
import { createFakeNotifications } from './support/fake-notifications';

// QA (PR 148): restart, days-limited periods, settings from 3.11.1 and the
// switch not being nested in a pressable (iOS accessibility).
jest.mock('expo-application', () => ({ nativeApplicationVersion: null }));
jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: jest.requireActual('../app.json').expo },
}));

const TODAY = localDate('2026-12-16');

function Probe() {
  const app = useApp();
  return (
    <Text testID="probe">
      {app.status === 'ready' ? JSON.stringify(app.settings.excuse) : 'loading'}
    </Text>
  );
}
const saved = () =>
  JSON.parse(screen.getByTestId('probe').props.children as string);

function newBackend(excuse?: unknown): MemoryBackend {
  const backend = createMemoryBackend();
  backend.preferences.set('onboarding', { completed: true });
  if (excuse !== undefined) {
    backend.preferences.set('settings', { ...DEFAULT_SETTINGS, excuse });
  }
  return backend;
}

function renderEntry(backend: MemoryBackend) {
  return render(
    <AppProviders
      i18n={createI18n('tr', () => undefined)}
      notifications={createFakeNotifications().port}
      clock={() => new Date('2026-12-16T12:00:00Z')}
      openStorage={async () => createMemoryStorage(backend)}
    >
      <ExcuseEntry today={TODAY} />
      <Probe />
    </AppProviders>,
  );
}

const toggle = () => screen.getByRole('switch', { name: 'Mazeret modu' });
const checked = () => toggle().props.accessibilityState.checked;
async function openSheet() {
  fireEvent.press(await screen.findByTestId('excuse-open'));
}

describe('Mazeret modu: QA round trips', () => {
  test('off stays off after an app restart; on again after restart', async () => {
    const backend = newBackend();
    const first = renderEntry(backend);
    await openSheet();
    await act(async () => fireEvent.press(toggle()));
    await waitFor(() => expect(checked()).toBe(true));
    await act(async () => fireEvent.press(toggle()));
    await waitFor(() => expect(checked()).toBe(false));
    first.unmount();

    const second = renderEntry(backend);
    await openSheet();
    expect(checked()).toBe(false);
    expect(screen.getByText('Ne kadar?')).toBeTruthy();
    expect(screen.queryByLabelText('Mazeret modu açık')).toBeNull();
    expect(saved()).toEqual([
      { from: '2026-12-16', to: '2026-12-16', stopped: true },
    ]);
    await act(async () => fireEvent.press(toggle()));
    await waitFor(() => expect(checked()).toBe(true));
    second.unmount();

    renderEntry(backend);
    await openSheet();
    expect(checked()).toBe(true);
    expect(saved()).toEqual([{ from: '2026-12-16', to: null }]);
  });

  test('a 7-day period turned off on its first day', async () => {
    renderEntry(newBackend());
    await openSheet();
    fireEvent.press(screen.getByRole('button', { name: /^Ne kadar\?/ }));
    fireEvent.press(await screen.findByRole('radio', { name: '7 gün' }));
    await act(async () => fireEvent.press(toggle()));
    await waitFor(() => expect(checked()).toBe(true));
    expect(saved()).toEqual([{ from: '2026-12-16', to: '2026-12-22' }]);
    expect(screen.getByText(/tarihine kadar/)).toBeTruthy();

    await act(async () => fireEvent.press(toggle()));
    await waitFor(() => expect(checked()).toBe(false));
    expect(saved()).toEqual([
      { from: '2026-12-16', to: '2026-12-16', stopped: true },
    ]);
  });

  test('a period started earlier and still running can be turned off', async () => {
    renderEntry(newBackend([{ from: '2026-12-10', to: '2026-12-20' }]));
    await openSheet();
    expect(checked()).toBe(true);
    await act(async () => fireEvent.press(toggle()));
    await waitFor(() => expect(checked()).toBe(false));
    expect(saved()).toEqual([
      { from: '2026-12-10', to: '2026-12-16', stopped: true },
    ]);
  });

  test('settings left by 3.11.1 (off without mark) can be turned off', async () => {
    // 3.11.1 stored "off" as a period ending today; after the update it
    // still shows on today, one tap turns it off.
    renderEntry(newBackend([{ from: '2026-12-10', to: '2026-12-16' }]));
    await openSheet();
    expect(checked()).toBe(true);
    await act(async () => fireEvent.press(toggle()));
    await waitFor(() => expect(checked()).toBe(false));
    expect(saved()).toEqual([
      { from: '2026-12-10', to: '2026-12-16', stopped: true },
    ]);
  });

  test('the switch and close button are not inside a pressable (iOS)', async () => {
    renderEntry(newBackend());
    await openSheet();
    for (const node of [toggle(), screen.getByTestId('excuse-close')]) {
      // Walk host and composite ancestors: no Pressable above the control
      // itself (Toggle and Button are Pressables).
      let parent = node.parent;
      let pressables = 0;
      while (parent) {
        if (parent.type === Pressable) pressables += 1;
        parent = parent.parent;
      }
      expect(pressables).toBeLessThanOrEqual(1);
    }
    // The backdrop still closes the sheet.
    fireEvent.press(screen.getAllByLabelText('Kapat')[0]);
    await waitFor(() =>
      expect(screen.queryByRole('switch', { name: 'Mazeret modu' })).toBeNull(),
    );
  });
});
