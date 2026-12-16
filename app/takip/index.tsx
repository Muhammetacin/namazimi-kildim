import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { ArrowButton } from '../../src/components/ArrowButton';
import { EmptyState } from '../../src/components/EmptyState';
import { useFit } from '../../src/components/fit';
import { HeatGrid } from '../../src/components/HeatGrid';
import { HeatLegend } from '../../src/components/HeatLegend';
import {
  datesOf,
  leadingBlanks,
  periodLabel,
  periodOf,
  stepPeriod,
  type PeriodKind,
} from '../../src/components/heatmap';
import { Screen } from '../../src/components/Screen';
import { ScreenHeader } from '../../src/components/ScreenHeader';
import { SegmentedControl } from '../../src/components/SegmentedControl';
import { YearHeatmap } from '../../src/components/YearHeatmap';
import {
  addDays,
  compareLocalDates,
  formatLocalDate,
  type LocalDate,
} from '../../src/domain/local-date';
import { PRAYERS } from '../../src/domain/prayer';
import {
  currentStreak,
  longestStreak,
  periodRate,
  periodStats,
  prayerRates,
} from '../../src/domain/statistics';
import {
  useApp,
  useRangeCounts,
  useTrackingStart,
  type AppState,
} from '../../src/services/app-context';
import { useNow } from '../../src/services/clock';
import { tokens } from '../../src/theme/tokens';
import { makeStyles } from '../../src/theme/theme';
import { ExcuseEntry } from '../../src/components/ExcuseEntry';
import { isExcused } from '../../src/domain/excuse';

export default function Tracking() {
  const app = useApp();
  const { t } = useTranslation();
  if (app.status !== 'ready') {
    return (
      <Screen>
        <ScreenHeader title={t('tracking.title')} />
        <EmptyState title={t('common.loading')} />
      </Screen>
    );
  }
  return <TrackingScreen app={app} />;
}

type TrackView = { kind: PeriodKind; anchor: LocalDate | null };

function TrackingScreen({
  app,
}: {
  app: Extract<AppState, { status: 'ready' }>;
}) {
  const styles = useStyles();
  const { t } = useTranslation();
  const router = useRouter();
  const now = useNow();
  const today = app.schedule.today(now);
  // Six month rows must leave the totals visible on short phones.
  const height = useWindowDimensions().height;
  const tiny = height < 600;
  const monthCell = tiny ? 22 : height < 760 ? 26 : 40;
  const { compact } = useFit();
  // Default "Ay" (v1.3); a null anchor follows today across midnight.
  const [view, setView] = useState<TrackView>({ kind: 'month', anchor: null });
  const period = periodOf(view.kind, view.anchor ?? today);
  const { counts, prayers, status } = useRangeCounts(
    app.repository,
    app.records,
    period.from,
    period.to,
  );
  // Days before tracking started count for nothing: no 0 % months for a
  // new user (NK-104).
  const start = useTrackingStart(app) ?? today;
  const from = laterDate(period.from, start);
  // Excuse mode days count for nothing either way (NK-111).
  const excuse = app.settings.excuse;
  const excused = (date: LocalDate) => isExcused(excuse, date);
  const stats = periodStats(counts, from, period.to, today, excused);
  // Previous week, month or year for the comparison line (NK-097).
  const before = periodOf(view.kind, addDays(period.from, -1));
  const previous = useRangeCounts(
    app.repository,
    app.records,
    before.from,
    before.to,
  );
  // The current streak can reach back past the shown period.
  const history = useRangeCounts(
    app.repository,
    app.records,
    addDays(today, -STREAK_DAYS),
    today,
  );
  const current = compareLocalDates(period.to, today) >= 0;
  const streak = current
    ? currentStreak(history.counts, today, STREAK_DAYS, excused)
    : longestStreak(counts, from, period.to, today, excused);
  const rates = prayerRates(prayers, from, period.to, today, excused);
  const percent = (value: number) =>
    t('tracking.percent', { value: Math.round(value * 100) });
  const rate = periodRate(stats);
  // No comparison when nothing was tracked in the previous period.
  const previousRate = periodRate(
    periodStats(
      previous.counts,
      laterDate(before.from, start),
      before.to,
      today,
      excused,
    ),
  );
  const showExcuse = anyExcused(datesOf(period), today, excused);
  const trend =
    rate !== null && previousRate !== null
      ? {
          mark: trendMark(rate, previousRate),
          text: t(`tracking.compare.${view.kind}`, {
            now: percent(rate),
            before: percent(previousRate),
          }),
        }
      : null;
  const year = Number(period.from.slice(0, 4));
  const open = (date: LocalDate) =>
    router.push({ pathname: '/takip/[date]', params: { date } });

  return (
    <Screen>
      <ScreenHeader
        title={t('tracking.title')}
        action={<ExcuseEntry today={today} />}
      />
      <SegmentedControl
        options={(['week', 'month', 'year'] as const).map((kind) => ({
          value: kind,
          label: t(`tracking.periods.${kind}`),
        }))}
        value={view.kind}
        onChange={(kind) => setView({ kind, anchor: null })}
      />
      {/* ‹ period › : browse earlier weeks, months and years (owner
          feedback 2026-12-01); the future cannot be opened. */}
      <View style={styles.row}>
        <ArrowButton
          direction="previous"
          label={t(`tracking.previous.${view.kind}`)}
          onPress={() =>
            setView({ kind: view.kind, anchor: stepPeriod(period, -1) })
          }
        />
        <View style={styles.period} accessible accessibilityRole="text">
          <Text style={styles.bold}>{periodLabel(t, period)}</Text>
          {view.kind === 'year' && (
            <Text style={styles.muted}>
              {t('tracking.yearDays', { count: datesOf(period).length })}
            </Text>
          )}
        </View>
        <ArrowButton
          direction="next"
          label={t(`tracking.next.${view.kind}`)}
          disabled={compareLocalDates(period.to, today) >= 0}
          onPress={() =>
            setView({ kind: view.kind, anchor: stepPeriod(period, 1) })
          }
        />
      </View>
      {status === 'error' && <EmptyState title={t('tracking.empty')} />}
      {status !== 'error' && view.kind === 'year' && (
        <YearHeatmap
          year={year}
          counts={counts}
          today={today}
          start={start}
          excused={excused}
          summary={t('tracking.yearSummary', {
            year,
            prayed: stats.prayed,
            complete: stats.completeDays,
          })}
          onSelect={open}
          onOpenMonth={(month) =>
            setView({ kind: 'month', anchor: formatLocalDate(year, month, 1) })
          }
        />
      )}
      {status !== 'error' && view.kind !== 'year' && (
        <HeatGrid
          dates={datesOf(period)}
          leading={leadingBlanks(period)}
          maxCellHeight={view.kind === 'month' ? monthCell : undefined}
          counts={counts}
          today={today}
          start={start}
          excused={excused}
          onSelect={open}
        />
      )}
      <HeatLegend excuse={showExcuse} />
      {/* Very short windows (< 600) drop the rule and the share bars, so
          everything fits without scrolling. */}
      {!tiny && <View style={styles.line} />}
      {/* Three short figures, per-prayer shares and the previous period
          (NK-097). Never a "missed" figure: unrecorded is not missed. */}
      <View style={styles.row}>
        <Stat
          label={t('tracking.stats.prayed')}
          accessibilityLabel={t(`tracking.prayed.${view.kind}`)}
          value={stats.prayed}
          unit={t('tracking.prayedUnit')}
          // The previous period as a small share and arrow here (NK-104).
          trend={
            trend && rate !== null
              ? { text: `${percent(rate)}${trend.mark}`, spoken: trend.text }
              : undefined
          }
        />
        <Stat
          label={t('tracking.stats.complete')}
          accessibilityLabel={t(`tracking.complete.${view.kind}`)}
          value={stats.completeDays}
          unit={t('tracking.completeUnit')}
        />
        <Stat
          label={t(
            current ? 'tracking.stats.streak' : 'tracking.stats.longest',
          )}
          accessibilityLabel={t('tracking.stats.streakLabel', {
            label: t(
              current ? 'tracking.stats.streak' : 'tracking.stats.longest',
            ),
          })}
          value={streak}
          unit={t('tracking.completeUnit')}
        />
      </View>
      {rates && (
        <View
          style={styles.rates}
          accessible
          accessibilityLabel={`${t('tracking.stats.byPrayer')}: ${PRAYERS.map(
            (prayer) => `${t(`prayers.${prayer}`)} ${percent(rates[prayer])}`,
          ).join(', ')}`}
        >
          {PRAYERS.map((prayer) => (
            <View key={prayer} style={styles.rate}>
              <Text style={styles.muted} numberOfLines={1}>
                {t(`prayers.${prayer}`)}
              </Text>
              {!tiny && (
                <View style={styles.bar}>
                  <View
                    style={[
                      styles.barFill,
                      { width: `${Math.round(rates[prayer] * 100)}%` },
                    ]}
                  />
                </View>
              )}
              <Text style={styles.rateValue}>{percent(rates[prayer])}</Text>
            </View>
          ))}
        </View>
      )}
      {!compact && (
        <Text style={[styles.muted, styles.centre]}>{t('tracking.hint')}</Text>
      )}
    </Screen>
  );
}

function Stat({
  label,
  accessibilityLabel,
  value,
  unit,
  trend,
}: {
  /** Share of this period with ▲/▼ against the previous one. */
  trend?: { text: string; spoken: string };
  label: string;
  /** Longer spoken label ("Bu ay kılınan"). */
  accessibilityLabel?: string;
  value: number;
  unit: string;
}) {
  const styles = useStyles();
  const { compact } = useFit();
  return (
    <View
      style={styles.stat}
      accessible
      accessibilityLabel={`${accessibilityLabel ?? label}: ${value} ${unit}${
        trend ? `. ${trend.spoken}` : ''
      }`}
    >
      <Text style={styles.muted} numberOfLines={1}>
        {label}
        {trend && <Text style={styles.trend}> {trend.text}</Text>}
      </Text>
      {/* Short windows: number and unit on one line, so the three figures,
          the shares per prayer and the comparison fit (NK-097). */}
      {compact ? (
        <Text style={styles.muted}>
          <Text style={[styles.number, styles.numberCompact]}>{value}</Text>{' '}
          {unit}
        </Text>
      ) : (
        <>
          <Text style={styles.number}>{value}</Text>
          <Text style={styles.muted}>{unit}</Text>
        </>
      )}
    </View>
  );
}

/** Up or down arrow after the comparison line; none when equal. */
/** Whether a passed day of the period is excused (legend, NK-111). */
function anyExcused(
  dates: readonly LocalDate[],
  today: LocalDate,
  excused: (date: LocalDate) => boolean,
): boolean {
  return dates.some((d) => !isAfter(d, today) && excused(d));
}

function isAfter(a: LocalDate, b: LocalDate): boolean {
  return compareLocalDates(a, b) > 0;
}

/** The later of two local dates. */
function laterDate(a: LocalDate, b: LocalDate): LocalDate {
  return compareLocalDates(a, b) < 0 ? b : a;
}

function trendMark(now: number, before: number): string {
  if (now === before) return '';
  return now > before ? UP : DOWN;
}
const UP = '\u00A0\u25B2';
const DOWN = '\u00A0\u25BC';

/** How far back the current streak is counted. */
const STREAK_DAYS = 400;

const useStyles = makeStyles((c) => ({
  rates: { flexDirection: 'row', gap: tokens.spacing.sm },
  rate: { flex: 1, gap: 3, alignItems: 'flex-start' },
  bar: {
    alignSelf: 'stretch',
    height: 4,
    borderRadius: 2,
    backgroundColor: c.inactive,
    overflow: 'hidden',
  },
  barFill: { height: 4, backgroundColor: c.primary },
  rateValue: {
    color: c.text,
    fontSize: tokens.typography.small,
    fontWeight: '700',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: tokens.spacing.sm,
  },
  period: { flex: 1, alignItems: 'center' },
  bold: { color: c.text, fontSize: 15, fontWeight: '700' },
  trend: { color: c.primary, fontWeight: '600' },
  muted: { color: c.muted, fontSize: tokens.typography.small },
  centre: { textAlign: 'center' },
  line: { height: 1, backgroundColor: c.rowBorder },
  // Start-aligned children, so numbers follow the reading direction (RTL).
  stat: { flex: 1, gap: 2, alignItems: 'flex-start' },
  number: { color: c.primary, fontSize: 28, fontWeight: '700' },
  numberCompact: { fontSize: 22 },
}));
