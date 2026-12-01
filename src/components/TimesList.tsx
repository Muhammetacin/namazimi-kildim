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
import { useFit } from './fit';

import { SvgIcon } from './SvgIcon';
import { TrackingSquare } from './TrackingSquare';
import type { SvgIconName } from './SvgIcon';

/**
 * One icon per time (owner choice 2026-12-01): the sun's path through the
 * day, then the moon.
 */
const TIME_ICONS: Record<TimeEvent, SvgIconName> = {
  fajr: 'sun',
  sunrise: 'sun',
  dhuhr: 'sunHigh',
  asr: 'haze',
  maghrib: 'sunset',
  isha: 'moon',
};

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
/** Row height on short windows (fit without scrolling, 2026-11-30). */
const COMPACT_ROW_HEIGHT = tokens.touchTarget;
const META_LINE = 14;

/**
 * Six rows of equal height (NK-034). Güneş has no square. The prayer name is
 * vertically aligned with its time (v1.3): an empty line above the name
 * balances the "Şu anki vakit" line below it, which every row reserves, so
 * the highlight never shifts the layout. (Absolute positioning would be
 * clipped on Android.)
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
  // Lower rows on short windows, so the six rows fit without scrolling.
  const { compact } = useFit();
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
        style={[
          styles.row,
          compact && styles.compactRow,
          isActive && styles.activeRow,
        ]}
      >
        <SvgIcon name={TIME_ICONS[event]} />
        <View style={styles.labels}>
          <View
            testID="balance-line"
            style={[styles.balance, compact && styles.compactMeta]}
          />
          <Text style={styles.name}>{name}</Text>
          <Text
            testID="current-line"
            style={[styles.meta, compact && styles.compactMeta]}
            numberOfLines={1}
            importantForAccessibility={isActive ? 'auto' : 'no'}
            accessibilityElementsHidden={!isActive}
          >
            {isActive ? t('times.current') : ''}
          </Text>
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
  return (
    <View style={[styles.list, compact && styles.compactList]}>
      {TIME_EVENTS.map(row)}
    </View>
  );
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
  compactRow: { minHeight: COMPACT_ROW_HEIGHT, paddingVertical: 1 },
  compactList: { gap: 4 },
  compactMeta: { height: 11, lineHeight: 11, fontSize: 10 },
  activeRow: {
    backgroundColor: tokens.colors.activeRow,
    borderColor: tokens.colors.activeRowBorder,
  },
  labels: { flex: 1, justifyContent: 'center' },
  balance: { height: META_LINE },
  name: { color: tokens.colors.text, fontSize: 14, fontWeight: '600' },
  meta: {
    height: META_LINE,
    lineHeight: META_LINE,
    color: tokens.colors.primary,
    fontSize: 11,
  },
  time: { color: tokens.colors.text, fontSize: 14, fontWeight: '700' },
  placeholder: { width: tokens.touchTarget },
});
