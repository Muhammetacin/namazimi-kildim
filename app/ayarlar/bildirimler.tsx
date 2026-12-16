import { useTranslation } from 'react-i18next';
import { EmptyState } from '../../src/components/EmptyState';
import { NotificationPreferences } from '../../src/components/NotificationPreferences';
import { Screen } from '../../src/components/Screen';
import { useApp } from '../../src/services/app-context';

/**
 * Bildirimler from Ayarlar: back header, no stepper (NK-047); changes are
 * saved at once, the back arrow returns (NK-095).
 */
export default function SettingsNotifications() {
  const app = useApp();
  const { t } = useTranslation();
  return (
    <Screen>
      {app.status === 'ready' ? (
        <NotificationPreferences app={app} mode="settings" />
      ) : (
        <EmptyState title={t('common.loading')} />
      )}
    </Screen>
  );
}
