import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { tokens } from '../theme/tokens';
import { makeStyles, useColors } from '../theme/theme';
import { heatScale, heatTextColor } from './heatmap';

/** Legend square size: readable digits inside (NK-098). */
export const LEGEND_SWATCH = 20;

/**
 * Heatmap scale as six squares with their number of prayers (0–5) inside,
 * in the same text colours as the day cells (NK-098).
 */
/** `excuse`: also explain the outlined excused days (NK-111). */
export function HeatLegend({ excuse = false }: { excuse?: boolean }) {
  const styles = useStyles();
  const colors = useColors();
  const { t } = useTranslation();
  return (
    <View
      style={styles.row}
      accessible
      accessibilityRole="image"
      accessibilityLabel={
        excuse
          ? `${t('tracking.legend')}. ${t('tracking.excuse.legend')}`
          : t('tracking.legend')
      }
    >
      {excuse && (
        <View style={styles.excuse} testID="legend-excuse">
          <View style={[styles.swatch, styles.excuseSwatch]} />
          <Text style={styles.excuseText}>{t('tracking.excuse.legend')}</Text>
        </View>
      )}
      {heatScale(colors).map((color, count) => (
        <View
          key={color}
          testID={`legend-${count}`}
          style={[styles.swatch, { backgroundColor: color }]}
        >
          <Text style={[styles.digit, { color: heatTextColor(count, colors) }]}>
            {count}
          </Text>
        </View>
      ))}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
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
  excuse: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginEnd: tokens.spacing.sm,
  },
  excuseSwatch: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: c.emptyRing,
  },
  excuseText: { color: c.muted, fontSize: tokens.typography.small },
  digit: { fontSize: tokens.typography.small, fontWeight: '700' },
}));
