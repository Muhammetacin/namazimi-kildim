import { getLocales } from 'expo-localization';
import { useEffect, useMemo, type ReactNode } from 'react';
import { I18nextProvider } from 'react-i18next';
import type { i18n as I18n } from 'i18next';
import type { Storage } from '../application/storage';
import {
  applyDirection,
  createI18n,
  isLanguage,
  languageFromDevice,
} from '../i18n';
import type { NotificationPort } from '../application/reminders';
import { AppProvider } from './app-context';
import { RemindersProvider } from './reminders';
import { ClockProvider, type Clock } from './clock';
import { StorageProvider } from './storage-context';

type Props = {
  children: ReactNode;
  /** Test seams; production uses the device language, real clock and storage. */
  i18n?: I18n;
  clock?: Clock;
  openStorage?: () => Promise<Storage>;
  notifications?: NotificationPort;
};

function deviceLanguage() {
  try {
    return languageFromDevice(getLocales());
  } catch {
    return languageFromDevice([]);
  }
}

export function AppProviders({
  children,
  i18n,
  clock,
  openStorage,
  notifications,
}: Props) {
  const instance = useMemo(() => i18n ?? createI18n(deviceLanguage()), [i18n]);

  useEffect(() => {
    const update = (language: string) => {
      // Native layout direction switches after the next app start (NK-049).
      if (isLanguage(language)) applyDirection(language);
    };
    update(instance.language);
    instance.on('languageChanged', update);
    return () => instance.off('languageChanged', update);
  }, [instance]);

  return (
    <I18nextProvider i18n={instance}>
      <ClockProvider clock={clock}>
        <StorageProvider open={openStorage}>
          <AppProvider>
            <RemindersProvider port={notifications}>
              {children}
            </RemindersProvider>
          </AppProvider>
        </StorageProvider>
      </ClockProvider>
    </I18nextProvider>
  );
}
