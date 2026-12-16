import { Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { LocalDate } from '../domain/local-date';
import { PRAYERS, type PrayerId } from '../domain/prayer';
import { formatLongDate } from '../i18n/format';
import { tokens } from '../theme/tokens';
import { makeStyles } from '../theme/theme';
import { TrackingSquare } from './TrackingSquare';

type Props = {
  date: LocalDate;
  recorded: ReadonlySet<PrayerId>;
  onToggle: (prayer: PrayerId) => void;
  disabled?: boolean;
  /** "Bugün n/5" row above the squares (Saat screen). */
  showCount?: boolean;
  /** Empty circles as open rings with "+" (Saat screen, NK-089). */
  inviting?: boolean;
  /** One-time tip under the circles; tapping it closes it (NK-089). */
  hint?: { text: string; onDismiss: () => void } | null;
  /**
   * Day detail repeats the squares in labelled rows below; screen readers
   * get those rows only, so each control is announced once.
   */
  accessibilityHidden?: boolean;
};

/** "Bugün n/5" and the five squares (NK-033); tap to mark or undo. */
export function DailyTracker({
  date,
  recorded,
  onToggle,
  disabled = false,
  showCount = true,
  inviting = false,
  hint = null,
  accessibilityHidden = false,
}: Props) {
  const styles = useStyles();
  const { t } = useTranslation();
  const dateText = formatLongDate(t, date);
  return (
    <View
      style={styles.wrap}
      importantForAccessibility={
        accessibilityHidden ? 'no-hide-descendants' : 'auto'
      }
      accessibilityElementsHidden={accessibilityHidden}
    >
      {showCount && (
        <View style={styles.row}>
          <Text style={styles.muted}>{t('home.today')}</Text>
          <Text
            style={styles.count}
            accessibilityLabel={`${t('home.today')} ${recorded.size}/5`}
          >
            {t('home.todayCount', { count: recorded.size })}
          </Text>
        </View>
      )}
      <View style={styles.five}>
        {PRAYERS.map((prayer) => (
          <View key={prayer} style={styles.column}>
            <TrackingSquare
              label={t('tracking.square', {
                prayer: t(`prayers.${prayer}`),
                date: dateText,
              })}
              recorded={recorded.has(prayer)}
              inviting={inviting}
              onPress={() => onToggle(prayer)}
              disabled={disabled}
            />
            <Text
              style={styles.label}
              importantForAccessibility="no"
              accessibilityElementsHidden
            >
              {t(`prayers.${prayer}`)}
            </Text>
          </View>
        ))}
      </View>
      {hint && (
        <Pressable
          accessibilityRole="button"
          accessibilityHint={t('home.trackerHintClose')}
          onPress={hint.onDismiss}
          style={styles.hint}
        >
          <Text style={styles.hintText}>{hint.text}</Text>
        </Pressable>
      )}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  wrap: { gap: tokens.spacing.xs },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  muted: { color: c.muted, fontSize: tokens.typography.small },
  count: { color: c.primary, fontSize: tokens.typography.small },
  five: { flexDirection: 'row' },
  column: { flex: 1, alignItems: 'center' },
  label: { color: c.text, fontSize: 12, textAlign: 'center' },
  hint: {
    alignSelf: 'center',
    paddingHorizontal: tokens.spacing.sm,
    paddingVertical: 2,
    borderRadius: tokens.radius.small,
    backgroundColor: c.selected,
  },
  hintText: {
    color: c.text,
    fontSize: tokens.typography.small,
    textAlign: 'center',
  },
}));
