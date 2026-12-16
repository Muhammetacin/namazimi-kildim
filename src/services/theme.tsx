import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect, type ReactNode } from 'react';
import { Platform } from 'react-native';
import { ThemeProvider, useColors, useColorSchemeName } from '../theme/theme';
import { useApp } from './app-context';

/** Paints what lies outside React: status bar, root view, browser chrome. */
function SystemColors() {
  const colors = useColors();
  const scheme = useColorSchemeName();
  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(colors.background).catch(
      () => undefined,
    );
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.body.style.backgroundColor = colors.background;
      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute('content', colors.background);
    }
  }, [colors]);
  return <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />;
}

/**
 * Light or dark mode from Ayarlar → Genel → Tema (NK-091). "Sistem" follows
 * the device, also while the settings are still loading.
 */
export function AppThemeProvider({ children }: { children: ReactNode }) {
  const app = useApp();
  const preference = app.status === 'ready' ? app.settings.theme : 'system';
  return (
    <ThemeProvider preference={preference}>
      <SystemColors />
      {children}
    </ThemeProvider>
  );
}
