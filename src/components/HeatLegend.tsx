import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { tokens } from '../theme/tokens';
import { HEAT_SCALE } from './heatmap';

/** "0 ▢▢▢▢▢▢ 5" legend of the heatmap scale. */
export function HeatLegend() {
  const { t } = useTranslation();
  return (
    <View
      style={styles.row}
      accessible
      accessibilityLabel={t('tracking.legend')}
    >
      <Text style={styles.text}>{t('tracking.legendLow')}</Text>
      {HEAT_SCALE.map((color) => (
        <View key={color} style={[styles.swatch, { backgroundColor: color }]} />
      ))}
      <Text style={styles.text}>{t('tracking.legendHigh')}</Text>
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
  swatch: { width: 14, height: 14, borderRadius: 3 },
  text: { fontSize: 10, color: tokens.colors.muted },
});
