import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { StorageError, type Storage } from '../src/application/storage';
import { createMemoryStorage } from '../src/infrastructure/storage/memory-storage';
import { StorageProvider, useStorage } from '../src/services/storage-context';
import { trText, WithI18n } from './support/i18n';

const STORAGE_ERROR_TITLE = trText.storageError.title;
const storageErrorMessages = trText.storageError;

jest.mock('../src/infrastructure/storage/open-storage', () => ({
  openAppStorage: jest.fn(),
}));

function Status() {
  const state = useStorage();
  return <Text>{`status:${state.status}`}</Text>;
}

test('provides repositories once storage is open', async () => {
  const open = jest.fn(async () => createMemoryStorage());
  render(
    <WithI18n>
      <StorageProvider open={open}>
        <Status />
      </StorageProvider>
    </WithI18n>,
  );
  expect(screen.getByText('status:loading')).toBeTruthy();
  expect(await screen.findByText('status:ready')).toBeTruthy();
});

test.each(['quota', 'corrupt', 'unavailable', 'unsupportedVersion'] as const)(
  'shows a clear error for %s and retries without losing data',
  async (kind) => {
    const open = jest
      .fn<Promise<Storage>, []>()
      .mockRejectedValueOnce(new StorageError(kind))
      .mockResolvedValueOnce(createMemoryStorage());
    render(
      <WithI18n>
        <StorageProvider open={open}>
          <Status />
        </StorageProvider>
      </WithI18n>,
    );
    expect(await screen.findByText(STORAGE_ERROR_TITLE)).toBeTruthy();
    expect(screen.getByText(storageErrorMessages[kind])).toBeTruthy();
    expect(storageErrorMessages[kind]).toMatch(/silinmedi/);
    fireEvent.press(screen.getByText(trText.common.retry));
    expect(await screen.findByText('status:ready')).toBeTruthy();
    expect(open).toHaveBeenCalledTimes(2);
  },
);

test('unknown failures are shown as unavailable', async () => {
  const open = jest.fn(() => Promise.reject(new Error('native crash')));
  render(
    <WithI18n>
      <StorageProvider open={open}>
        <Status />
      </StorageProvider>
    </WithI18n>,
  );
  expect(
    await screen.findByText(storageErrorMessages.unavailable),
  ).toBeTruthy();
});
