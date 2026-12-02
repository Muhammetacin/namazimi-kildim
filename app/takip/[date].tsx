import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { BackHeader } from '../../src/components/BackHeader';
import { DailyTracker } from '../../src/components/DailyTracker';
import { DateNavigator } from '../../src/components/DateNavigator';
import { DAY_RING_SIZE, DayRing } from '../../src/components/DayRing';
import { EmptyState } from '../../src/components/EmptyState';
import { FitBox, useFit } from '../../src/components/fit';
import { clockTime } from '../../src/components/home-text';
import { Screen } from '../../src/components/Screen';
import { TrackingSquare } from '../../src/components/TrackingSquare';
import {
  addDays,
  compareLocalDates,
  parseLocalDate,
  type LocalDate,
} from '../../src/domain/local-date';
import { PRAYERS } from '../../src/domain/prayer';
import { formatLongDate } from '../../src/i18n/format';
import {
  useApp,
  useDayRecords,
  type AppState,
} from '../../src/services/app-context';
import { useNow } from '../../src/services/clock';
import { tokens } from '../../src/theme/tokens';

export default function DayDetail() {
  const app = useApp();
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ date?: string }>();
  if (app.status !== 'ready') {
    return (
      <Screen>
        <BackHeader title={t('detail.title')} fallback="/takip" />
        <EmptyState title={t('common.loading')} />
      </Screen>
    );
  }
  // A new date (deep link, heatmap) starts a fresh screen state: the day
  // shown and the lower bound both come from the opened date.
  return <DetailScreen key={params.date} app={app} param={params.date} />;
}

function DetailScreen({
  app,
  param,
}: {
  app: Extract<AppState, { status: 'ready' }>;
  param: string | undefined;
}) {
  const { t, i18n } = useTranslation();
  const { compact } = useFit();
  const now = useNow();
  const today = app.schedule.today(now);
  const opened = parseLocalDate(param);
  const [date, setDate] = useState<LocalDate | null>(opened);
  const [earliest, setEarliest] = useState<LocalDate | null>(null);
  const records = useDayRecords(app.records, date ?? today);

  useEffect(() => {
    let active = true;
    app.repository.earliest().then(
      (value) => active && setEarliest(value),
      () => undefined,
    );
    return () => {
      active = false;
    };
  }, [app.repository]);

  if (!opened || !date || compareLocalDates(opened, today) > 0) {
    return (
      <Screen>
        <BackHeader title={t('detail.title')} fallback="/takip" />
        <EmptyState title={t('detail.invalidDate')} />
      </Screen>
    );
  }

  // NK-041: back to the first recorded day (or the opened one), not past today.
  const lower =
    earliest && compareLocalDates(earliest, opened) < 0 ? earliest : opened;
  const canPrevious = compareLocalDates(date, lower) > 0;
  const canNext = compareLocalDates(date, today) < 0;
  const day = app.schedule.day(date);
  const count = records.prayers.size;
  const dateText = formatLongDate(t, date);
  const toggle = (prayer: (typeof PRAYERS)[number]) =>
    app.records.toggle(date, prayer).catch(() => undefined);
  const { settings } = app;

  return (
    <Screen>
      <BackHeader title={t('detail.title')} fallback="/takip" />
      <DateNavigator
        date={date}
        isToday={false}
        large
        canPrevious={canPrevious}
        canNext={canNext}
        onStep={(d) => setDate(addDays(date, d))}
      />
      {/* The ring takes the height left over (no scrolling). */}
      <FitBox aspect={1} maxWidth={DAY_RING_SIZE} minHeight={72}>
        {(size) => (
          <DayRing
            size={size}
            count={count}
            countText={t('detail.ringCount', { count })}
            label={t('detail.ringLabel')}
            accessibilityLabel={t('detail.ringAccessible', { count })}
          />
        )}
      </FitBox>
      {/* Short windows: the list below has the same squares. */}
      {!compact && (
        <DailyTracker
          date={date}
          recorded={records.prayers}
          onToggle={toggle}
          showCount={false}
          accessibilityHidden
        />
      )}
      <View>
        {PRAYERS.map((prayer) => {
          const at = day[prayer];
          return (
            <View key={prayer} style={styles.item}>
              <Text style={styles.name}>{t(`prayers.${prayer}`)}</Text>
              <Text style={styles.muted}>
                {at
                  ? clockTime(
                      at,
                      settings.timeZone,
                      settings.timeFormat,
                      i18n.language,
                    )
                  : '—'}
              </Text>
              <TrackingSquare
                label={t('tracking.square', {
                  prayer: t(`prayers.${prayer}`),
                  date: dateText,
                })}
                recorded={records.prayers.has(prayer)}
                onPress={() => toggle(prayer)}
              />
            </View>
          );
        })}
      </View>
      <Text style={styles.abdest}>
        {t('abdest.day', { count: app.abdest[date ?? today] ?? 0 })}
      </Text>
      {!compact && (
        <Text style={[styles.muted, styles.centre]}>{t('detail.hint')}</Text>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: tokens.colors.rowBorder,
  },
  name: { flex: 1, color: tokens.colors.text, fontSize: 15 },
  abdest: {
    color: tokens.colors.emerald,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  muted: { color: tokens.colors.muted, fontSize: tokens.typography.small },
  centre: { textAlign: 'center' },
});
