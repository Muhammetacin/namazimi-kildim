import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { ArrowButton } from './ArrowButton';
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
  const arrow = (days: -1 | 1) => (
    <ArrowButton
      direction={days < 0 ? 'previous' : 'next'}
      label={t(days < 0 ? 'times.previousDay' : 'times.nextDay')}
      disabled={days < 0 ? !canPrevious : !canNext}
      onPress={() => onStep(days)}
    />
  );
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
  large: { fontSize: 19 },
  centre: { alignItems: 'center', flex: 1 },
  date: { color: tokens.colors.text, fontSize: 14, fontWeight: '600' },
  muted: { color: tokens.colors.muted, fontSize: tokens.typography.small },
});
