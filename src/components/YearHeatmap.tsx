import { useEffect, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { compareLocalDates, type LocalDate } from '../domain/local-date';
import { tokens } from '../theme/tokens';
import { useLayoutRtl } from './direction';
import {
  heatColor,
  YEAR_CELL,
  YEAR_GAP,
  YEAR_STEP,
  yearLayout,
  yearScrollOffset,
} from './heatmap';

type Props = {
  year: number;
  counts: ReadonlyMap<LocalDate, number>;
  today: LocalDate;
  /** Text summary for screen readers (cells are below the 48 pt target). */
  summary: string;
  /** Month labels are the accessible way to reach a day: they open the month view. */
  onOpenMonth: (month: number) => void;
  /** Tapping a cell opens that day (touch only; see `summary`). */
  onSelect: (date: LocalDate) => void;
};

const LABEL_HEIGHT = 14;
const PADDING = 3;

/**
 * Scroll position that shows the month at `offset` (measured from the start
 * of the year). In RTL the content is mirrored: native scroll views count from
 * the physical left edge, browsers count from the right with negative values.
 */
export function labelPosition(x: number, rtl: boolean) {
  return rtl && Platform.OS === 'web' ? { right: x } : { start: x };
}

export function scrollX(
  offset: number,
  content: number,
  viewport: number,
  rtl: boolean,
  web: boolean,
): number {
  const max = Math.max(0, content - viewport);
  const fromStart = Math.min(offset, max);
  if (!rtl) return fromStart;
  return web ? -fromStart : max - fromStart;
}

/**
 * Year heatmap (NK-040): 7 rows Mon–Sun, one 9 pt column per week, month
 * labels above their first week, today outlined, opened scrolled to today.
 */
export function YearHeatmap({
  year,
  counts,
  today,
  summary,
  onOpenMonth,
  onSelect,
}: Props) {
  const { t } = useTranslation();
  const layout = yearLayout(year);
  const scroll = useRef<ScrollView>(null);
  const months = t('tracking.monthsShort', { returnObjects: true }) as string[];
  const longMonths = t('date.months', { returnObjects: true }) as string[];
  const width = layout.columns * YEAR_STEP;
  const rtl = useLayoutRtl();
  const [viewport, setViewport] = useState(0);
  const x = scrollX(
    yearScrollOffset(layout, today),
    width + 2 * PADDING,
    viewport,
    rtl,
    Platform.OS === 'web',
  );

  useEffect(() => {
    if (viewport === 0) return;
    const timer = setTimeout(
      () => scroll.current?.scrollTo({ x, animated: false }),
      0,
    );
    return () => clearTimeout(timer);
  }, [x, viewport]);

  return (
    <View>
      <Text style={styles.hidden} accessibilityRole="summary">
        {summary}
      </Text>
      <ScrollView
        ref={scroll}
        horizontal
        testID="year-scroll"
        onLayout={(event) => setViewport(event.nativeEvent.layout.width)}
      >
        <View style={{ width: width + 2 * PADDING, padding: PADDING }}>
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
                  labelPosition(layout.monthColumns[m] * YEAR_STEP, rtl),
                ]}
              >
                <Text style={styles.monthText}>{label}</Text>
              </Pressable>
            ))}
          </View>
          <View
            style={styles.columns}
            importantForAccessibility="no-hide-descendants"
            accessibilityElementsHidden
          >
            {Array.from({ length: layout.columns }, (_, col) => (
              <View key={col} style={styles.column}>
                {Array.from({ length: 7 }, (_, row) => {
                  const index = col * 7 + row - layout.leading;
                  const date = layout.dates[index];
                  if (!date) return <View key={row} style={styles.cell} />;
                  const future = compareLocalDates(date, today) > 0;
                  return (
                    <Pressable
                      key={row}
                      testID={`year-${date}`}
                      disabled={future}
                      onPress={() => onSelect(date)}
                      hitSlop={1}
                      style={[
                        styles.cell,
                        { backgroundColor: heatColor(counts.get(date) ?? 0) },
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
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  hidden: { position: 'absolute', width: 1, height: 1, opacity: 0 },
  month: {
    position: 'absolute',
    top: 0,
    height: LABEL_HEIGHT,
    justifyContent: 'center',
  },
  monthText: { fontSize: 10, color: tokens.colors.muted },
  columns: { flexDirection: 'row', gap: YEAR_GAP },
  column: { gap: YEAR_GAP },
  cell: { width: YEAR_CELL, height: YEAR_CELL, borderRadius: 2 },
  today: { borderWidth: 1.5, borderColor: tokens.colors.text },
  future: { opacity: 0.4 },
});
