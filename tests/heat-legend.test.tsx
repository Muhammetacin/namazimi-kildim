import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { HeatLegend, LEGEND_SWATCH } from '../src/components/HeatLegend';
import { WithI18n } from './support/i18n';

test('legend shows readable digits 0–5 and one description (NK-098)', () => {
  render(
    <WithI18n>
      <HeatLegend />
    </WithI18n>,
  );
  expect(
    screen.getByLabelText('Renk ölçeği: 0 ile 5 namaz arası'),
  ).toBeTruthy();
  for (const count of [0, 1, 2, 3, 4, 5]) {
    const swatch = screen.getByTestId(`legend-${count}`);
    expect(StyleSheet.flatten(swatch.props.style).width).toBe(LEGEND_SWATCH);
    const digit = screen.getByText(String(count));
    expect(
      StyleSheet.flatten(digit.props.style).fontSize,
    ).toBeGreaterThanOrEqual(12);
  }
});
