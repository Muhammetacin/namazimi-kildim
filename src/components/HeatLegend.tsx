import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { tokens } from '../theme/tokens';
import { HEAT_SCALE, heatTextColor } from './heatmap';

/** Legend square size: readable digits inside (NK-098). */
export const LEGEND_SWATCH = 20;

/**
 * Heatmap scale as six squares with their number of prayers (0–5) inside,
 * in the same text colours as the day cells (NK-098).
 */
export function HeatLegend() {
  const { t } = useTranslation();
  return (
    <View
      style={styles.row}
      accessible
      accessibilityRole="image"
      accessibilityLabel={t('tracking.legend')}
    >
      {HEAT_SCALE.map((color, count) => (
        <View
          key={color}
          testID={`legend-${count}`}
          style={[styles.swatch, { backgroundColor: color }]}
        >
          <Text style={[styles.digit, { color: heatTextColor(count) }]}>
            {count}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 4,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  swatch: {
    width: LEGEND_SWATCH,
    height: LEGEND_SWATCH,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  digit: { fontSize: tokens.typography.small, fontWeight: '700' },
});
