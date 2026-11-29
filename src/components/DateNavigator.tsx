import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { LocalDate } from '../domain/local-date';
import { formatLongDate, formatWeekday } from '../i18n/format';
import { tokens } from '../theme/tokens';

type Props = {
  date: LocalDate;
  isToday: boolean;
  onStep: (days: -1 | 1) => void;
};

/** ‹ date › with ≥48 pt arrows; "Bugün" or the weekday below (NK-035). */
export function DateNavigator({ date, isToday, onStep }: Props) {
  const { t } = useTranslation();
  const arrow = (days: -1 | 1) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t(days < 0 ? 'times.previousDay' : 'times.nextDay')}
      onPress={() => onStep(days)}
      style={styles.arrow}
    >
      <Text style={styles.arrowText}>{days < 0 ? '‹' : '›'}</Text>
    </Pressable>
  );
  return (
    <View style={styles.row}>
      {arrow(-1)}
      <View style={styles.centre} accessible accessibilityRole="text">
        <Text style={styles.date}>{formatLongDate(t, date)}</Text>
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
  arrowText: { fontSize: 24, lineHeight: 28, color: tokens.colors.text },
  centre: { alignItems: 'center', flex: 1 },
  date: { color: tokens.colors.text, fontSize: 14, fontWeight: '600' },
  muted: { color: tokens.colors.muted, fontSize: tokens.typography.small },
});
