import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { chevrons, useLayoutRtl } from './direction';
import type { LocalDate } from '../domain/local-date';
import { formatLongDate, formatWeekday } from '../i18n/format';
import { tokens } from '../theme/tokens';

type Props = {
  date: LocalDate;
  /** Shows "Bugün" instead of the weekday (Vakitler). */
  isToday: boolean;
  onStep: (days: -1 | 1) => void;
  canPrevious?: boolean;
  canNext?: boolean;
  /** Day detail uses a larger date (v1.3 h2). */
  large?: boolean;
};

/** ‹ date › with ≥48 pt arrows; "Bugün" or the weekday below (NK-035). */
export function DateNavigator({
  date,
  isToday,
  onStep,
  canPrevious = true,
  canNext = true,
  large = false,
}: Props) {
  const { t } = useTranslation();
  const arrows = chevrons(useLayoutRtl());
  const arrow = (days: -1 | 1) => {
    const enabled = days < 0 ? canPrevious : canNext;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t(days < 0 ? 'times.previousDay' : 'times.nextDay')}
        accessibilityState={{ disabled: !enabled }}
        aria-disabled={!enabled}
        disabled={!enabled}
        onPress={() => onStep(days)}
        style={[styles.arrow, !enabled && styles.disabled]}
      >
        <Text style={styles.arrowText}>
          {days < 0 ? arrows.back : arrows.forward}
        </Text>
      </Pressable>
    );
  };
  return (
    <View style={styles.row}>
      {arrow(-1)}
      <View style={styles.centre} accessible accessibilityRole="text">
        <Text style={[styles.date, large && styles.large]}>
          {formatLongDate(t, date)}
        </Text>
        <Text style={styles.muted}>
          {isToday ? t('times.today') : formatWeekday(t, date)}
        </Text>
      </View>
      {arrow(1)}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  arrow: {
    minWidth: tokens.touchTarget,
    minHeight: tokens.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: { opacity: 0.4 },
  large: { fontSize: 19 },
  arrowText: { fontSize: 24, lineHeight: 28, color: tokens.colors.text },
  centre: { alignItems: 'center', flex: 1 },
  date: { color: tokens.colors.text, fontSize: 14, fontWeight: '600' },
  muted: { color: tokens.colors.muted, fontSize: tokens.typography.small },
});
