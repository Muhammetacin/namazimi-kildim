import { StyleSheet } from 'react-native';
import { palette } from '../../src/theme/palette';

/**
 * Theme hooks without React, for tests that call a component as a plain
 * function: always the light palette.
 */
export function plainTheme() {
  const actual = jest.requireActual('../../src/theme/theme');
  return {
    ...actual,
    useColors: () => palette,
    useColorSchemeName: () => 'light',
    makeStyles: (factory: (c: typeof palette) => object) => {
      const styles = StyleSheet.create(factory(palette) as never);
      return () => styles;
    },
  };
}
