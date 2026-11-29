import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { EmptyState } from '../../src/components/EmptyState';
import { NotificationPreferences } from '../../src/components/NotificationPreferences';
import { Screen } from '../../src/components/Screen';
import { useApp } from '../../src/services/app-context';

/** Bildirimler from Ayarlar: back header and "Tamam", no stepper (NK-047). */
export default function SettingsNotifications() {
  const app = useApp();
  const router = useRouter();
  const { t } = useTranslation();
  return (
    <Screen>
      {app.status === 'ready' ? (
        <NotificationPreferences
          app={app}
          mode="settings"
          onDone={() =>
            router.canGoBack() ? router.back() : router.replace('/ayarlar')
          }
        />
      ) : (
        <EmptyState title={t('common.loading')} />
      )}
    </Screen>
  );
}
