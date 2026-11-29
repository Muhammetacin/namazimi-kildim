import { AppTabs } from '../src/components/AppTabs';
import { AppProviders } from '../src/services/app-providers';

export default function RootLayout() {
  return (
    <AppProviders>
      <AppTabs />
    </AppProviders>
  );
}
