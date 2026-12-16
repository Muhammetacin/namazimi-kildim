import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { compareLocalDates, type LocalDate } from '../domain/local-date';
import { formatLongDate } from '../i18n/format';
import { makeStyles, useColors } from '../theme/theme';
import { heatColor, heatTextColor } from './heatmap';

type Props = {
  dates: readonly LocalDate[];
  leading: number;
  /**
   * Month view: cells are at most this tall, so the six rows leave room for
   * the totals below on small phones. Week cells stay square.
   */
  maxCellHeight?: number;
  counts: ReadonlyMap<LocalDate, number>;
  today: LocalDate;
  /** First tracked day: earlier days are neutral, not "0" (NK-104). */
  start?: LocalDate;
  /** Excused days (NK-111): a dashed outline instead of a colour. */
  excused?: (date: LocalDate) => boolean;
  onSelect: (date: LocalDate) => void;
};

/**
 * Week and month heatmap: Monday-first columns with Pzt–Paz headers, the
 * day number in each cell, today outlined, future days inactive (NK-038/039).
 */
export function HeatGrid({
  dates,
  leading,
  maxCellHeight,
  counts,
  today,
  start,
  excused,
  onSelect,
}: Props) {
  const styles = useStyles();
  const colors = useColors();
  const { t } = useTranslation();
  const [width, setWidth] = useState(0);
  const square = (width - 6 * GAP) / 7;
  // Square cells (aspect ratio until the width is known), capped in height
  // for the month view. An explicit height replaces the aspect ratio: on
  // native `aspectRatio: undefined` does not reset an earlier value.
  const cellSize =
    width > 0
      ? {
          height:
            maxCellHeight === undefined
              ? square
              : Math.min(square, maxCellHeight),
        }
      : styles.square;
  const weekdays = t('tracking.weekdaysShort', {
    returnObjects: true,
  }) as string[];
  const cells: (LocalDate | null)[] = [
    ...Array<null>(leading).fill(null),
    ...dates,
  ];
  while (cells.length % 7) cells.push(null);
  const rows = Array.from({ length: cells.length / 7 }, (_, i) =>
    cells.slice(i * 7, i * 7 + 7),
  );

  return (
    <View
      style={styles.grid}
      testID="heat-grid"
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
    >
      <View
        style={styles.row}
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
      >
        {weekdays.map((day) => (
          <Text key={day} style={styles.weekday}>
            {day}
          </Text>
        ))}
      </View>
      {rows.map((row, r) => (
        <View key={r} style={styles.row}>
          {row.map((date, i) => {
            if (!date)
              return <View key={`pad-${i}`} style={[styles.cell, cellSize]} />;
            const count = counts.get(date) ?? 0;
            const future = compareLocalDates(date, today) > 0;
            const isToday = date === today;
            const untracked = !!start && compareLocalDates(date, start) < 0;
            const excuse = !untracked && !!excused?.(date);
            return (
              <Pressable
                key={date}
                testID={`heat-${date}`}
                accessibilityRole="button"
                accessibilityLabel={t('tracking.cell', {
                  date: formatLongDate(t, date),
                  count,
                })}
                accessibilityState={{ disabled: future, selected: isToday }}
                aria-disabled={future}
                aria-current={isToday ? 'date' : undefined}
                disabled={future}
                onPress={() => onSelect(date)}
                style={[
                  styles.cell,
                  cellSize,
                  styles.day,
                  { backgroundColor: heatColor(count, colors) },
                  untracked && styles.untracked,
                  excuse && styles.excused,
                  isToday && styles.today,
                  future && styles.future,
                ]}
              >
                <Text
                  style={[
                    styles.number,
                    { color: heatTextColor(count, colors) },
                    (untracked || excuse) && styles.untrackedNumber,
                  ]}
                >
                  {Number(date.slice(8))}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const GAP = 4;

const useStyles = makeStyles((c) => ({
  grid: { gap: 4 },
  row: { flexDirection: 'row', gap: 4 },
  weekday: {
    flex: 1,
    textAlign: 'center',
    fontSize: 12,
    color: c.muted,
  },
  cell: { flex: 1 },
  // Before tracking started: no fill, faded number (NK-104).
  untracked: { backgroundColor: 'transparent' },
  untrackedNumber: { color: c.muted },
  excused: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: c.emptyRing,
  },
  square: { aspectRatio: 1 },
  day: { borderRadius: 3, alignItems: 'center', justifyContent: 'center' },
  today: { borderWidth: 2, borderColor: c.text },
  future: { opacity: 0.4 },
  number: { fontSize: 12 },
}));
