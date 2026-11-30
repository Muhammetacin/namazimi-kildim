import { fireEvent, render, screen } from '@testing-library/react-native';
import { InstallApp } from '../src/components/InstallApp';
import { UpdateBanner } from '../src/components/UpdateBanner';
import type { PwaState } from '../src/services/pwa-types';
import { WithI18n } from './support/i18n';

let mockState: PwaState;
jest.mock('../src/services/pwa', () => ({ usePwa: () => mockState }));

const none: PwaState = {
  updateReady: false,
  applyUpdate: jest.fn(),
  install: { kind: 'none' },
};

test('no banner and no install row in the native apps or an installed PWA', () => {
  mockState = none;
  render(
    <WithI18n>
      <UpdateBanner />
      <InstallApp />
    </WithI18n>,
  );
  expect(screen.toJSON()).toBeNull();
});

test('update ready: "Yenile" applies it (NK-060)', () => {
  const applyUpdate = jest.fn();
  mockState = { ...none, updateReady: true, applyUpdate };
  render(
    <WithI18n>
      <UpdateBanner />
    </WithI18n>,
  );
  expect(screen.getByText('Uygulamanın yeni sürümü hazır.')).toBeTruthy();
  fireEvent.press(screen.getByRole('button', { name: 'Yenile' }));
  expect(applyUpdate).toHaveBeenCalledTimes(1);
});

test('install prompt (Chromium) and iOS steps (NK-062)', () => {
  const install = jest.fn(async () => true);
  mockState = { ...none, install: { kind: 'prompt', install } };
  render(
    <WithI18n>
      <InstallApp />
    </WithI18n>,
  );
  fireEvent.press(
    screen.getByLabelText(
      'Uygulamayı yükle, Ana ekrandan aç, internetsiz de çalışsın',
    ),
  );
  expect(install).toHaveBeenCalled();
  screen.unmount();

  mockState = { ...none, install: { kind: 'ios' } };
  render(
    <WithI18n>
      <InstallApp />
    </WithI18n>,
  );
  expect(
    screen.getByText(/Paylaş düğmesine dokun ve "Ana Ekrana Ekle"/),
  ).toBeTruthy();
});
