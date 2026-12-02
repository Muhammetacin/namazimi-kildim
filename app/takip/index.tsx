import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { ArrowButton } from '../../src/components/ArrowButton';
import { sumAbdest } from '../../src/domain/abdest';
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
  compareLocalDates,
  formatLocalDate,
  type LocalDate,
} from '../../src/domain/local-date';
import { periodStats } from '../../src/domain/statistics';
import {
  useApp,
  useRangeCounts,
  type AppState,
} from '../../src/services/app-context';
import { useNow } from '../../src/services/clock';
import { tokens } from '../../src/theme/tokens';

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
  const { t } = useTranslation();
  const router = useRouter();
  const now = useNow();
  const today = app.schedule.today(now);
  // Six month rows must leave the totals visible on short phones.
  const height = useWindowDimensions().height;
  const monthCell = height < 600 ? 22 : height < 760 ? 24 : 40;
  const { compact } = useFit();
  // Default "Ay" (v1.3); a null anchor follows today across midnight.
  const [view, setView] = useState<TrackView>({ kind: 'month', anchor: null });
  const period = periodOf(view.kind, view.anchor ?? today);
  const { counts, status } = useRangeCounts(
    app.repository,
    app.records,
    period.from,
    period.to,
  );
  const stats = periodStats(counts, period.from, period.to, today);
  const year = Number(period.from.slice(0, 4));
  const open = (date: LocalDate) =>
    router.push({ pathname: '/takip/[date]', params: { date } });

  return (
    <Screen>
      <ScreenHeader title={t('tracking.title')} />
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
          onSelect={open}
        />
      )}
      <HeatLegend />
      {!compact && <View style={styles.line} />}
      <View style={styles.row}>
        <Stat
          compact={compact}
          label={t(`tracking.prayed.${view.kind}`)}
          value={stats.prayed}
          unit={t('tracking.prayedUnit')}
        />
        <Stat
          compact={compact}
          label={t(`tracking.complete.${view.kind}`)}
          value={stats.completeDays}
          unit={t('tracking.completeUnit')}
        />
      </View>
      {/* Abdest count of the period (NK-085): same style as the prayer
          count, under it on the start side (owner decision 2026-12-02). */}
      <View style={styles.row}>
        <Stat
          compact={compact}
          label={t(`abdest.period.${view.kind}`)}
          value={sumAbdest(app.abdest, period.from, period.to)}
          unit={t('abdest.unit')}
        />
        <View style={styles.stat} />
      </View>
      {!compact && (
        <Text style={[styles.muted, styles.centre]}>{t('tracking.hint')}</Text>
      )}
    </Screen>
  );
}

function Stat({
  label,
  value,
  unit,
  compact,
}: {
  label: string;
  value: number;
  unit: string;
  compact: boolean;
}) {
  return (
    <View
      style={styles.stat}
      accessible
      accessibilityLabel={`${label}: ${value} ${unit}`}
    >
      <Text style={styles.muted}>{label}</Text>
      {compact ? (
        // Short phones: number and unit on one line, so the abdest row fits.
        <View style={styles.inline}>
          <Text style={[styles.number, styles.compactNumber]}>{value}</Text>
          <Text style={styles.muted}>{unit}</Text>
        </View>
      ) : (
        <>
          <Text style={styles.number}>{value}</Text>
          <Text style={styles.muted}>{unit}</Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: tokens.spacing.sm,
  },
  period: { flex: 1, alignItems: 'center' },
  bold: { color: tokens.colors.text, fontSize: 15, fontWeight: '700' },
  muted: { color: tokens.colors.muted, fontSize: tokens.typography.small },
  centre: { textAlign: 'center' },
  line: { height: 1, backgroundColor: tokens.colors.rowBorder },
  // Start-aligned children, so numbers follow the reading direction (RTL).
  stat: { flex: 1, gap: 2, alignItems: 'flex-start' },
  number: { color: tokens.colors.primary, fontSize: 28, fontWeight: '700' },
  compactNumber: { fontSize: 22 },
  inline: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: tokens.spacing.xs,
  },
});
