import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { LocalDate } from '../domain/local-date';
import { isPrayerId, type PrayerId } from '../domain/prayer';
import {
  TIME_EVENTS,
  type DayPrayerTimes,
  type TimeEvent,
} from '../domain/prayer-times';
import { formatLongDate } from '../i18n/format';
import { tokens } from '../theme/tokens';
import { SvgIcon } from './SvgIcon';
import { TrackingSquare } from './TrackingSquare';

type Props = {
  day: DayPrayerTimes;
  /** The active prayer on this date, if any. */
  active: PrayerId | null;
  recorded: ReadonlySet<PrayerId>;
  formatTime: (instant: Date) => string;
  /** False for future dates: times are shown, records are blocked. */
  canRecord: boolean;
  onToggle: (prayer: PrayerId) => void;
  date: LocalDate;
};

export const TIME_ROW_HEIGHT = 64;

/**
 * Six rows of equal height (NK-034). Güneş has no square. The prayer name is
 * vertically aligned with its time (v1.3); "Şu anki vakit" hangs below the
 * name, positioned absolutely, so the highlight never shifts the layout.
 */
export function TimesList({
  day,
  active,
  recorded,
  formatTime,
  canRecord,
  onToggle,
  date,
}: Props) {
  const { t } = useTranslation();
  const dateText = formatLongDate(t, date);
  const row = (event: TimeEvent) => {
    const prayer = isPrayerId(event) ? event : null;
    const isActive = prayer !== null && prayer === active;
    const at = day[event];
    const name = t(`prayers.${event}`);
    const toggle = prayer && canRecord ? () => onToggle(prayer) : undefined;
    return (
      <Pressable
        key={event}
        testID={`time-row-${event}`}
        onPress={toggle}
        disabled={!toggle}
        accessible={false}
        style={[styles.row, isActive && styles.activeRow]}
      >
        <SvgIcon name={event === 'isha' ? 'moon' : 'sun'} />
        <View style={styles.labels}>
          <Text style={styles.name}>{name}</Text>
          {isActive && (
            <Text testID="current-line" style={styles.meta}>
              {t('times.current')}
            </Text>
          )}
        </View>
        <Text style={styles.time}>
          {at ? formatTime(at) : t('times.unavailable')}
        </Text>
        {prayer ? (
          <TrackingSquare
            label={t('tracking.square', { prayer: name, date: dateText })}
            recorded={recorded.has(prayer)}
            onPress={() => onToggle(prayer)}
            disabled={!canRecord}
          />
        ) : (
          <View style={styles.placeholder} />
        )}
      </Pressable>
    );
  };
  return <View style={styles.list}>{TIME_EVENTS.map(row)}</View>;
}

const styles = StyleSheet.create({
  list: { gap: 10 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: tokens.colors.rowBorder,
    borderRadius: tokens.radius.card,
    paddingHorizontal: 14,
    paddingVertical: 4,
    backgroundColor: tokens.colors.card,
    minHeight: TIME_ROW_HEIGHT,
  },
  activeRow: {
    backgroundColor: tokens.colors.activeRow,
    borderColor: tokens.colors.activeRowBorder,
  },
  labels: { flex: 1, justifyContent: 'center' },
  name: { color: tokens.colors.text, fontSize: 14, fontWeight: '600' },
  meta: {
    position: 'absolute',
    top: '100%',
    left: 0,
    color: tokens.colors.primary,
    fontSize: 11,
  },
  time: { color: tokens.colors.text, fontSize: 14, fontWeight: '700' },
  placeholder: { width: tokens.touchTarget },
});
