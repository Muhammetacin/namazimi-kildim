import { useEffect } from 'react';
import { AppTabs } from '../src/components/AppTabs';
import { RotateNotice } from '../src/components/RotateNotice';
import { UpdateBanner } from '../src/components/UpdateBanner';
import { AppProviders } from '../src/services/app-providers';
import { HeadingFontProvider } from '../src/services/fonts';
import { AppThemeProvider } from '../src/services/theme';
import { LiveActivitySync, WidgetSync } from '../src/services/widget';
import { registerServiceWorker } from '../src/services/pwa';

export default function RootLayout() {
  // Web: offline start and updates (NK-060); a no-op in the native apps.
  useEffect(() => registerServiceWorker(), []);
  return (
    <AppProviders>
      {/* Light or dark colours (NK-091). */}
      <AppThemeProvider>
        {/* Brand font for headings: El Messiri, Amiri in Arabic (NK-099). */}
        <HeadingFontProvider>
          <AppTabs />
          <UpdateBanner />
          <RotateNotice />
          <WidgetSync />
          <LiveActivitySync />
        </HeadingFontProvider>
      </AppThemeProvider>
    </AppProviders>
  );
}
