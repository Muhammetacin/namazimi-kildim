import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { decodeSettings, DEFAULT_SETTINGS } from '../src/domain/settings';
import { darkPalette, palette } from '../src/theme/palette';
import {
  makeStyles,
  resolveScheme,
  ThemeProvider,
  type ThemePreference,
} from '../src/theme/theme';

test('system follows the device; light and dark are fixed (NK-091)', () => {
  expect(resolveScheme('system', 'dark')).toBe('dark');
  expect(resolveScheme('system', 'light')).toBe('light');
  expect(resolveScheme('system', null)).toBe('light');
  expect(resolveScheme('light', 'dark')).toBe('light');
  expect(resolveScheme('dark', 'light')).toBe('dark');
});

const useStyles = makeStyles((c) => ({ label: { color: c.text } }));

function Label() {
  const styles = useStyles();
  return <Text style={styles.label}>Saat</Text>;
}

test.each<[ThemePreference, string]>([
  ['light', palette.text],
  ['dark', darkPalette.text],
])('styles follow the %s theme', (preference, color) => {
  render(
    <ThemeProvider preference={preference}>
      <Label />
    </ThemeProvider>,
  );
  expect(screen.getByText('Saat')).toHaveStyle({ color });
});

test('the theme is saved and older settings default to system', () => {
  expect(DEFAULT_SETTINGS.theme).toBe('system');
  const saved = { ...DEFAULT_SETTINGS, theme: 'dark' };
  expect(decodeSettings(saved).value.theme).toBe('dark');
  const { theme: _theme, ...older } = DEFAULT_SETTINGS;
  void _theme;
  const decoded = decodeSettings(older);
  expect(decoded.value.theme).toBe('system');
  expect(decoded.issues).toEqual([]);
});
