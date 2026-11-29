import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  createOnboardingRepository,
  type OnboardingRepository,
} from '../application/onboarding-repository';
import {
  createPrayerRecordRepository,
  type PrayerRecordRepository,
} from '../application/prayer-record-repository';
import {
  createSettingsRepository,
  type SettingsRepository,
} from '../application/settings-repository';
import {
  isStorageError,
  type Storage,
  type StorageErrorKind,
} from '../application/storage';
import { StorageErrorScreen } from '../components/StorageErrorScreen';
import { openAppStorage } from '../infrastructure/storage/open-storage';

/**
 * Composition root for persistence: the only place outside infrastructure
 * that knows which adapter runs. Screens use the repositories from context.
 */
export type StorageServices = {
  storage: Storage;
  settings: SettingsRepository;
  records: PrayerRecordRepository;
  onboarding: OnboardingRepository;
};

export type StorageState =
  | { status: 'loading' }
  | { status: 'ready'; services: StorageServices }
  | { status: 'error'; kind: StorageErrorKind };

const StorageContext = createContext<StorageState>({ status: 'loading' });

export function createStorageServices(storage: Storage): StorageServices {
  return {
    storage,
    settings: createSettingsRepository(storage),
    records: createPrayerRecordRepository(storage),
    onboarding: createOnboardingRepository(storage),
  };
}

type Props = {
  children: ReactNode;
  /** Injected in tests; defaults to SQLite on native, IndexedDB on web. */
  open?: () => Promise<Storage>;
};

export function StorageProvider({ children, open: openProp }: Props) {
  const open = openProp ?? openAppStorage;
  const [state, setState] = useState<StorageState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    let opened: Storage | null = null;
    setState({ status: 'loading' });
    open().then(
      (storage) => {
        opened = storage;
        if (active) {
          setState({
            status: 'ready',
            services: createStorageServices(storage),
          });
        } else {
          storage.close().catch(() => undefined);
        }
      },
      (error: unknown) => {
        // Only the kind is kept; the error is never logged.
        if (active) {
          setState({
            status: 'error',
            kind: isStorageError(error) ? error.kind : 'unavailable',
          });
        }
      },
    );
    return () => {
      active = false;
      opened?.close().catch(() => undefined);
    };
  }, [open, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  if (state.status === 'error') {
    return <StorageErrorScreen kind={state.kind} onRetry={retry} />;
  }
  return (
    <StorageContext.Provider value={state}>{children}</StorageContext.Provider>
  );
}

export function useStorage(): StorageState {
  return useContext(StorageContext);
}
