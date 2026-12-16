import { render, waitFor } from '@testing-library/react-native';
import {
  createMemoryBackend,
  createMemoryStorage,
} from '../src/infrastructure/storage/memory-storage';
import { publishWidgetSnapshot } from '../src/infrastructure/widget/widget';
import { AppProviders } from '../src/services/app-providers';
import { WidgetSync } from '../src/services/widget';
import { testI18n } from './support/i18n';

jest.mock('../src/infrastructure/widget/widget', () => ({
  publishWidgetSnapshot: jest.fn(),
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
