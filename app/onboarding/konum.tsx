import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { EmptyState } from '../../src/components/EmptyState';
import { LocationPicker } from '../../src/components/LocationPicker';
import { Screen } from '../../src/components/Screen';
import { useApp } from '../../src/services/app-context';
import { cityCatalog, deviceLocation } from '../../src/services/cities';

/** Onboarding step 2/3 (NK-046). */
export default function OnboardingLocation() {
  const app = useApp();
  const router = useRouter();
  const { t } = useTranslation();
  return (
    <Screen>
      {app.status === 'ready' ? (
        <LocationPicker
          app={app}
          mode="onboarding"
          catalog={cityCatalog}
          position={deviceLocation}
          onDone={() => router.push('/onboarding/bildirimler')}
        />
      ) : (
        <EmptyState title={t('common.loading')} />
      )}
    </Screen>
  );
}
