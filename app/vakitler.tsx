import { useState } from 'react';
import { Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import { DateNavigator } from '../src/components/DateNavigator';
import { EmptyState } from '../src/components/EmptyState';
import { useFit } from '../src/components/fit';
import { clockTime } from '../src/components/home-text';
import { Screen } from '../src/components/Screen';
import { ScreenHeader } from '../src/components/ScreenHeader';
import { asrSchoolLabel, methodLabel } from '../src/components/setting-labels';
import { TimesList } from '../src/components/TimesList';
import { addDays, compareLocalDates } from '../src/domain/local-date';
import {
  useApp,
  useDayRecords,
  type AppState,
} from '../src/services/app-context';
import { useNow } from '../src/services/clock';
import { tokens } from '../src/theme/tokens';
import { makeStyles } from '../src/theme/theme';
import { useHeadingFont } from '../src/services/fonts';

export default function Times() {
  const app = useApp();
  const { t } = useTranslation();
  if (app.status !== 'ready') {
    return (
      <Screen>
        <EmptyState title={t('common.loading')} />
      </Screen>
    );
  }
  return <TimesScreen app={app} />;
}

function TimesScreen({ app }: { app: Extract<AppState, { status: 'ready' }> }) {
  const styles = useStyles();
  const heading = useHeadingFont();
  const { t, i18n } = useTranslation();
  const now = useNow();
  const { compact } = useFit();
  // An offset from today keeps "Bugün" correct when midnight passes.
  const [offset, setOffset] = useState(0);
  const { schedule, settings, records } = app;
  const today = schedule.today(now);
  const date = addDays(today, offset);
  const day = schedule.day(date);
  const period = schedule.active(now);
  const dayRecords = useDayRecords(records, date);
  const active =
    period.kind === 'prayer' && period.date === date ? period.prayer : null;
  const canRecord = compareLocalDates(date, today) <= 0;

  return (
    <Screen>
      <ScreenHeader location={settings.location.name} />
      <Text
        accessibilityRole="header"
        style={[styles.title, compact && styles.compactTitle, heading]}
      >
        {t('times.title')}
      </Text>
      <DateNavigator
        date={date}
        isToday={offset === 0}
        onStep={(d) => setOffset((o) => o + d)}
      />
      <TimesList
        day={day}
        date={date}
        active={active}
        recorded={dayRecords.prayers}
        canRecord={canRecord}
        formatTime={(at) =>
          clockTime(at, settings.timeZone, settings.timeFormat, i18n.language)
        }
        onToggle={(prayer) =>
          records.toggle(date, prayer).catch(() => undefined)
        }
      />
      {/* Short windows: the method is in Ayarlar → Namaz vakitleri. */}
      {!compact && (
        <Text style={styles.method}>
          {t('times.methodLine', {
            method: methodLabel(t, settings.method),
            asr: asrSchoolLabel(t, settings.asrSchool),
          })}
        </Text>
      )}
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  title: {
    color: c.text,
    fontSize: 25,
    lineHeight: 31,
    fontWeight: '600',
  },
  compactTitle: { fontSize: 20, lineHeight: 25 },
  method: {
    color: c.muted,
    fontSize: tokens.typography.small,
    textAlign: 'center',
  },
}));
