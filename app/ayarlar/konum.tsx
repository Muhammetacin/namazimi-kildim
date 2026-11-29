import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { EmptyState } from '../../src/components/EmptyState';
import { LocationPicker } from '../../src/components/LocationPicker';
import { Screen } from '../../src/components/Screen';
import { useApp } from '../../src/services/app-context';
import { cityCatalog, deviceLocation } from '../../src/services/cities';

/** Konum from Ayarlar: back header and "Tamam", no stepper (NK-046). */
export default function SettingsLocation() {
  const app = useApp();
  const router = useRouter();
  const { t } = useTranslation();
  return (
    <Screen>
      {app.status === 'ready' ? (
        <LocationPicker
          app={app}
          mode="settings"
          catalog={cityCatalog}
          position={deviceLocation}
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
