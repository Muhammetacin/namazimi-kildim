import { useEffect, useState } from 'react';
import { Redirect } from 'expo-router';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AbdestEntry } from '../src/components/AbdestEntry';
import { Button } from '../src/components/Button';
import { ConfirmPulse } from '../src/components/ConfirmPulse';
import { DailyTracker } from '../src/components/DailyTracker';
import { EmptyState } from '../src/components/EmptyState';
import {
  activePrayerText,
  clockTime,
  kildimButtonState,
  nextPrayer,
} from '../src/components/home-text';
import { FitBox, useFit } from '../src/components/fit';
import { KerahatBadge, KerahatTooltip } from '../src/components/KerahatBadge';
import { DIAL_ASPECT, PrayerDial } from '../src/components/PrayerDial';
import { Screen } from '../src/components/Screen';
import { ScreenHeader } from '../src/components/ScreenHeader';
import { activeKerahat, kerahatWindows } from '../src/domain/kerahat';
import { TIME_EVENTS, type TimeEvent } from '../src/domain/prayer-times';
import { formatDialDate } from '../src/i18n/format';
import {
  useApp,
  useDayRecords,
  type AppState,
} from '../src/services/app-context';
import { useNow } from '../src/services/clock';
import { prayerFeedback } from '../src/services/feedback';
import { diagnoseRequested } from '../src/services/diagnose-launch';
import { tokens } from '../src/theme/tokens';
import { makeStyles } from '../src/theme/theme';
import { useHeadingFont } from '../src/services/fonts';

export default function Home() {
  const app = useApp();
  const { t } = useTranslation();
  if (diagnoseRequested()) return <Redirect href="/diagnose" />;
  if (app.status !== 'ready') {
    return (
      <Screen>
        <EmptyState title={t('common.loading')} />
      </Screen>
    );
  }
  // First launch: onboarding until it is finished or skipped (NK-050).
  if (!app.onboarded) return <Redirect href="/onboarding" />;
  return <Clock app={app} />;
}

function Clock({ app }: { app: Extract<AppState, { status: 'ready' }> }) {
  const styles = useStyles();
  const heading = useHeadingFont();
  const { t, i18n } = useTranslation();
  const now = useNow();
  const { compact } = useFit();
  const { schedule, settings, records } = app;
  const language = i18n.language;
  const today = schedule.today(now);
  const day = schedule.day(today);
  const period = schedule.active(now);
  const kerahat = activeKerahat(now, [day]);
  const kerahatInfo = kerahat && {
    key: kerahat.start.toISOString(),
    endsAt: clockTime(
      kerahat.end,
      settings.timeZone,
      settings.timeFormat,
      language,
    ),
    minutesLeft: Math.ceil((kerahat.end.getTime() - now.getTime()) / 60_000),
  };
  const [tooltipOpen, setTooltipOpen] = useState(false);
  // A new or ended window closes the tooltip.
  useEffect(() => setTooltipOpen(false), [kerahatInfo?.key]);
  // The dial's accessible text names the kerahat times (NK-078).
  const kerahatText = t('kerahat.dial', {
    list: kerahatWindows(day)
      .map(
        (window) =>
          `${clockTime(window.start, settings.timeZone, settings.timeFormat, language)}–${clockTime(window.end, settings.timeZone, settings.timeFormat, language)}`,
      )
      .join(', '),
  });
  const todayRecords = useDayRecords(records, today);
  const activeDate = period.kind === 'prayer' ? period.date : today;
  const activeRecords = useDayRecords(records, activeDate);
  const text = activePrayerText(t, period, language);
  const button = kildimButtonState(
    t,
    period,
    period.kind === 'prayer' && activeRecords.prayers.has(period.prayer),
  );
  const labels = Object.fromEntries(
    TIME_EVENTS.map((e) => [e, t(`prayers.${e}`)]),
  ) as Record<TimeEvent, string>;
  const city = settings.location.name.split(',')[0] || settings.location.name;
  const ignore = () => undefined; // failures revert the optimistic update
  const next = nextPrayer(schedule.day, today, now);

  return (
    <Screen>
      <ScreenHeader location={city} pin action={<AbdestEntry />} />
      {/* Active prayer above the dial (owner feedback 2026-11-30). */}
      {text ? (
        <View style={styles.titleRow}>
          {/* Equal side slots keep the title centred. */}
          <View style={styles.side} />
          <View style={[styles.centre, styles.titleText]}>
            <Text accessibilityRole="header" style={[styles.title, heading]}>
              {text.title}
            </Text>
            {/* The remaining time is the biggest number (NK-102). */}
            <Text style={styles.muted} accessibilityLabel={text.detail}>
              {text.detailParts.before}
              <Text style={styles.duration}>{text.detailParts.duration}</Text>
              {text.detailParts.after}
            </Text>
          </View>
          {/* Red "!" while a kerahat time lasts (NK-079). */}
          <View style={styles.side}>
            {kerahatInfo && (
              <KerahatBadge
                key={kerahatInfo.key}
                endsAt={kerahatInfo.endsAt}
                open={tooltipOpen}
                onToggle={() => setTooltipOpen((value) => !value)}
              />
            )}
          </View>
          {kerahatInfo && tooltipOpen && <KerahatTooltip {...kerahatInfo} />}
        </View>
      ) : (
        <EmptyState
          title={t('empty.noTimesTitle')}
          body={t('empty.noTimesBody')}
        />
      )}
      {/* The dial takes the height left over, so the screen never scrolls. */}
      <FitBox aspect={DIAL_ASPECT} minHeight={compact ? 112 : 160}>
        {(width) => (
          <PrayerDial
            width={width}
            day={day}
            period={period}
            now={now}
            timeZone={settings.timeZone}
            labels={labels}
            // A small dial has no room for the weekday at 12 px (NK-108).
            dateText={formatDialDate(t, today, language, width < 220)}
            timeText={clockTime(
              now,
              settings.timeZone,
              settings.timeFormat,
              language,
            )}
            compactTime={settings.timeFormat === '12h'}
            accessibilityLabel={
              text
                ? kerahatWindows(day).length
                  ? `${text.accessibility}. ${kerahatText}`
                  : text.accessibility
                : t('empty.noTimesTitle')
            }
          />
        )}
      </FitBox>
      {/* "Sonraki: İkindi 14:29" (NK-088); after Yatsı tomorrow's Sabah. */}
      {next && (
        <Text style={styles.next} accessibilityLiveRegion="polite">
          {t('home.nextPrayer', {
            prayer: t(`prayers.${next.prayer}`),
            time: clockTime(
              next.at,
              settings.timeZone,
              settings.timeFormat,
              language,
            ),
          })}
        </Text>
      )}
      <DailyTracker
        date={today}
        recorded={todayRecords.prayers}
        inviting
        hint={
          app.trackerHint
            ? { text: t('home.trackerHint'), onDismiss: app.dismissTrackerHint }
            : null
        }
        onToggle={(prayer) => {
          if (app.trackerHint) app.dismissTrackerHint();
          records.toggle(today, prayer).catch(ignore);
        }}
      />
      {/* Kıldım at the bottom, just above the tab bar in thumb reach (owner
          decision 2026-12-16, NK-087); the dial takes the room above. */}
      <View style={compact ? styles.actionCompact : styles.action}>
        {/* Short pulse and a haptic tap when Kıldım is pressed (NK-086). */}
        <ConfirmPulse active={button.disabled && period.kind === 'prayer'}>
          <Button
            label={button.label}
            disabled={button.disabled}
            tone={button.done ? 'success' : 'primary'}
            onPress={() => {
              if (period.kind !== 'prayer') return;
              prayerFeedback.confirm();
              records.mark(period.date, period.prayer).catch(ignore);
            }}
          />
        </ConfirmPulse>
      </View>
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  // Fixed at the bottom with a steady gap above the tab bar (NK-087).
  action: { paddingTop: tokens.spacing.sm, paddingBottom: tokens.spacing.lg },
  actionCompact: {
    paddingTop: tokens.spacing.xs,
    paddingBottom: tokens.spacing.sm,
  },
  next: {
    color: c.text,
    fontSize: tokens.typography.caption,
    fontWeight: '600',
    textAlign: 'center',
  },
  centre: { alignItems: 'center', gap: 5 },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', zIndex: 10 },
  titleText: { flex: 1 },
  side: { width: tokens.touchTarget, alignItems: 'flex-end' },
  title: {
    color: c.primary,
    fontSize: 25,
    lineHeight: 31,
    fontWeight: '600',
    textAlign: 'center',
  },
  muted: {
    color: c.muted,
    fontSize: tokens.typography.small,
    textAlign: 'center',
  },
  duration: {
    color: c.primary,
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
}));
