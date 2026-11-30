import { useEffect } from 'react';
import { AppTabs } from '../src/components/AppTabs';
import { RotateNotice } from '../src/components/RotateNotice';
import { UpdateBanner } from '../src/components/UpdateBanner';
import { AppProviders } from '../src/services/app-providers';
import { registerServiceWorker } from '../src/services/pwa';

export default function RootLayout() {
  // Web: offline start and updates (NK-060); a no-op in the native apps.
  useEffect(() => registerServiceWorker(), []);
  return (
    <AppProviders>
      <AppTabs />
      <UpdateBanner />
      <RotateNotice />
    </AppProviders>
  );
}
