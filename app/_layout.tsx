import { AppTabs } from '../src/components/AppTabs';
import { StorageProvider } from '../src/services/storage-context';

export default function RootLayout() {
  return (
    <StorageProvider>
      <AppTabs />
    </StorageProvider>
  );
}
