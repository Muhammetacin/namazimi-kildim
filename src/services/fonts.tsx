import { useFonts } from 'expo-font';
import { createContext, useContext, type ReactNode } from 'react';
import type { TextStyle } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  HEADING_FONTS,
  headingFontFor,
  type HeadingFontFamily,
} from '../theme/fonts';

const SOURCES: Record<HeadingFontFamily, number> = {
  [HEADING_FONTS.latin]: require('@expo-google-fonts/el-messiri/600SemiBold/ElMessiri_600SemiBold.ttf'),
  [HEADING_FONTS.arabic]: require('@expo-google-fonts/amiri/700Bold/Amiri_700Bold.ttf'),
};

const HeadingFont = createContext<HeadingFontFamily | null>(null);

/**
 * Loads the heading font of the UI language only (Amiri is ~400 KB, so
 * the web app fetches it only in Arabic). Until it is loaded, headings use
 * the system font: nothing waits for it (NK-099).
 */
export function HeadingFontProvider({ children }: { children: ReactNode }) {
  const { i18n } = useTranslation();
  const family = headingFontFor(i18n.language);
  const [loaded, error] = useFonts({ [family]: SOURCES[family] });
  return (
    <HeadingFont.Provider value={loaded && !error ? family : null}>
      {children}
    </HeadingFont.Provider>
  );
}

/**
 * Style for a heading: the brand font once loaded. Custom fonts carry their
 * own weight, so the bold weight is reset (Android otherwise falls back).
 */
export function useHeadingFont(): TextStyle | null {
  const family = useContext(HeadingFont);
  return family ? { fontFamily: family, fontWeight: 'normal' } : null;
}
