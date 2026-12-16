import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { compareLocalDates, type LocalDate } from '../domain/local-date';
import { makeStyles, useColors } from '../theme/theme';
import { heatColor, YEAR_CELL, YEAR_GAP, yearLayout } from './heatmap';

type Props = {
  year: number;
  counts: ReadonlyMap<LocalDate, number>;
  today: LocalDate;
  /** First tracked day: earlier days are neutral, not "0" (NK-104). */
  start?: LocalDate;
  /** Excused days (NK-111): an outline instead of a colour. */
  excused?: (date: LocalDate) => boolean;
  /** Text summary for screen readers (cells are below the 48 pt target). */
  summary: string;
  /** Month labels are the accessible way to reach a day: they open the month view. */
  onOpenMonth: (month: number) => void;
  /** Tapping a cell opens that day (touch only; see `summary`). */
  onSelect: (date: LocalDate) => void;
};

const LABEL_HEIGHT = 14;
const PADDING = 3;
/** Largest step (cell + gap) on wide windows. */
const MAX_STEP = 14;

/**
 * Cell size for the available width: all weeks of the year side by side,
 * so the whole year is visible without scrolling (owner decision
 * 2026-11-30). The gap is 1 pt when cells get small.
 */
export function yearCellSize(width: number, columns: number) {
  const step = Math.max(
    3,
    Math.min(MAX_STEP, Math.floor(((width - 2 * PADDING) / columns) * 10) / 10),
  );
  const gap = step >= 9 ? YEAR_GAP : 1;
  return { step, gap, cell: step - gap };
}

/**
 * Year heatmap (NK-040): 7 rows Mon–Sun, one column per week, month labels
 * above their first week, today outlined. The whole year fits the width.
 */
export function YearHeatmap({
  year,
  counts,
  today,
  start,
  excused,
  summary,
  onOpenMonth,
  onSelect,
}: Props) {
  const styles = useStyles();
  const colors = useColors();
  const { t } = useTranslation();
  const layout = yearLayout(year);
  const months = t('tracking.monthsShort', { returnObjects: true }) as string[];
  const longMonths = t('date.months', { returnObjects: true }) as string[];
  const [width, setWidth] = useState(0);
  const { step, gap, cell } = yearCellSize(
    width || layout.columns * (YEAR_CELL + YEAR_GAP),
    layout.columns,
  );
  const size = { width: cell, height: cell };
  // About 4.3 week columns per month; a 12 px name needs about 26 px.
  const sparse = step * 4.3 < 26;

  return (
    <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      <Text style={styles.hidden} accessibilityRole="summary">
        {summary}
      </Text>
      <View style={{ padding: PADDING }}>
        <View style={{ height: LABEL_HEIGHT + 4 }}>
          {months.map((label, m) => (
            <Pressable
              key={label}
              accessibilityRole="button"
              accessibilityLabel={t('tracking.openMonth', {
                month: longMonths[m],
              })}
              onPress={() => onOpenMonth(m + 1)}
              hitSlop={{ top: 14, bottom: 14, left: 4, right: 4 }}
              style={[
                styles.month,
                // Native swaps `start` in RTL; react-native-web does not, so the web
                // uses `right` explicitly.
                { start: layout.monthColumns[m] * step },
              ]}
            >
              {/* Narrow windows: every other month name, so 12 px names
                  do not run into each other (NK-108). */}
              <Text style={styles.monthText}>
                {sparse && m % 2 === 1 ? '' : label}
              </Text>
            </Pressable>
          ))}
        </View>
        <View
          style={[styles.columns, { gap }]}
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
        >
          {Array.from({ length: layout.columns }, (_, col) => (
            <View key={col} style={{ gap }}>
              {Array.from({ length: 7 }, (_, row) => {
                const index = col * 7 + row - layout.leading;
                const date = layout.dates[index];
                if (!date)
                  return <View key={row} style={[styles.cell, size]} />;
                const future = compareLocalDates(date, today) > 0;
                const untracked = !!start && compareLocalDates(date, start) < 0;
                return (
                  <Pressable
                    key={row}
                    testID={`year-${date}`}
                    disabled={future}
                    onPress={() => onSelect(date)}
                    hitSlop={1}
                    style={[
                      styles.cell,
                      size,
                      {
                        backgroundColor: heatColor(
                          counts.get(date) ?? 0,
                          colors,
                        ),
                      },
                      untracked && styles.untracked,
                      !untracked && excused?.(date) && styles.excused,
                      date === today && styles.today,
                      future && styles.future,
                    ]}
                  />
                );
              })}
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  hidden: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
    overflow: 'hidden',
  },
  month: {
    position: 'absolute',
    top: 0,
    height: LABEL_HEIGHT,
    justifyContent: 'center',
  },
  monthText: { fontSize: 12, color: c.muted },
  columns: { flexDirection: 'row' },
  cell: { borderRadius: 2 },
  today: { borderWidth: 1.5, borderColor: c.text },
  future: { opacity: 0.4 },
  untracked: { backgroundColor: c.inactive, opacity: 0.35 },
  excused: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: c.emptyRing,
  },
}));
