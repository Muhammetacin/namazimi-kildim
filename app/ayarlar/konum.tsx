import { useTranslation } from 'react-i18next';
import { EmptyState } from '../../src/components/EmptyState';
import { LocationPicker } from '../../src/components/LocationPicker';
import { Screen } from '../../src/components/Screen';
import { useApp } from '../../src/services/app-context';
import { cityCatalog, deviceLocation } from '../../src/services/cities';

/**
 * Konum from Ayarlar: back header, no stepper (NK-046); a city is saved at
 * once and the back arrow returns (NK-106).
 */
export default function SettingsLocation() {
  const app = useApp();
  const { t } = useTranslation();
  return (
    <Screen>
      {app.status === 'ready' ? (
        <LocationPicker
          app={app}
          mode="settings"
          catalog={cityCatalog}
          position={deviceLocation}
        />
      ) : (
        <EmptyState title={t('common.loading')} />
      )}
    </Screen>
  );
}
