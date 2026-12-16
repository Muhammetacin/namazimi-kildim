import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { StyleSheet, useColorScheme } from 'react-native';
import { darkPalette, palette as lightPalette, type Palette } from './palette';

export type ColorScheme = 'light' | 'dark';
export type ThemePreference = 'system' | ColorScheme;

type ThemeValue = { scheme: ColorScheme; colors: Palette };

const ThemeContext = createContext<ThemeValue>({
  scheme: 'light',
  colors: lightPalette,
});

/** The scheme for a preference; "system" follows the device (NK-091). */
export function resolveScheme(
  preference: ThemePreference,
  system: string | null | undefined,
): ColorScheme {
  if (preference !== 'system') return preference;
  return system === 'dark' ? 'dark' : 'light';
}

export function paletteFor(scheme: ColorScheme): Palette {
  return scheme === 'dark' ? darkPalette : lightPalette;
}

/** Light or dark colours for everything below (NK-091). */
export function ThemeProvider({
  preference,
  children,
}: {
  preference: ThemePreference;
  children: ReactNode;
}) {
  const system = useColorScheme();
  const scheme = resolveScheme(preference, system);
  const value = useMemo(
    () => ({ scheme, colors: paletteFor(scheme) }),
    [scheme],
  );
  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useColors(): Palette {
  return useContext(ThemeContext).colors;
}

export function useColorSchemeName(): ColorScheme {
  return useContext(ThemeContext).scheme;
}

/**
 * Styles that follow the theme: created once per palette, so switching
 * between light and dark re-renders with the other set.
 */
export function makeStyles<T extends StyleSheet.NamedStyles<T>>(
  factory: (colors: Palette) => T,
): () => T {
  const cache = new Map<Palette, T>();
  return function useStyles() {
    const colors = useColors();
    let styles = cache.get(colors);
    if (!styles) {
      styles = StyleSheet.create(factory(colors));
      cache.set(colors, styles);
    }
    return styles;
  };
}
