import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';
import { Text } from 'react-native';
import { ExcuseEntry } from '../src/components/ExcuseEntry';
import { localDate } from '../src/domain/local-date';
import { createI18n } from '../src/i18n';
import {
  createMemoryBackend,
  createMemoryStorage,
} from '../src/infrastructure/storage/memory-storage';
import { AppProviders } from '../src/services/app-providers';
import { useApp } from '../src/services/app-context';
import { createFakeNotifications } from './support/fake-notifications';

jest.mock('expo-application', () => ({ nativeApplicationVersion: null }));
jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: jest.requireActual('../app.json').expo },
}));

const TODAY = localDate('2026-11-29');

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

function renderEntry() {
  const backend = createMemoryBackend();
  backend.preferences.set('onboarding', { completed: true });
  render(
    <AppProviders
      i18n={createI18n('tr', () => undefined)}
      notifications={createFakeNotifications().port}
      clock={() => new Date('2026-11-29T12:00:00Z')}
      openStorage={async () => createMemoryStorage(backend)}
    >
      <ExcuseEntry today={TODAY} />
      <Probe />
    </AppProviders>,
  );
}

const toggle = () => screen.getByRole('switch', { name: 'Mazeret modu' });
const checked = () => toggle().props.accessibilityState.checked;

describe('Mazeret modu toggle (NK-111)', () => {
  test('can be turned on and off again the same day', async () => {
    renderEntry();
    fireEvent.press(await screen.findByTestId('excuse-open'));
    expect(checked()).toBe(false);
    expect(screen.getByText('Ne kadar?')).toBeTruthy();

    await act(async () => fireEvent.press(toggle()));
    await waitFor(() => expect(checked()).toBe(true));
    expect(screen.queryByText('Ne kadar?')).toBeNull();
    expect(screen.getByLabelText('Mazeret modu açık')).toBeTruthy();

    // Bug 3.11.1: the toggle stayed on here.
    await act(async () => fireEvent.press(toggle()));
    await waitFor(() => expect(checked()).toBe(false));
    expect(screen.getByText('Ne kadar?')).toBeTruthy();
    expect(screen.queryByLabelText('Mazeret modu açık')).toBeNull();
    // Today stays excused after turning off.
    expect(saved()).toEqual([
      { from: '2026-11-29', to: '2026-11-29', stopped: true },
    ]);

    // And on again.
    await act(async () => fireEvent.press(toggle()));
    await waitFor(() => expect(checked()).toBe(true));
    expect(saved()).toEqual([{ from: '2026-11-29', to: null }]);
  });
});
