import { useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { activePrayerText, clockTime } from '../components/home-text';
import { localDate } from '../domain/local-date';
import { liveActivityContent } from '../domain/live-activity';
import { buildWidgetSnapshot } from '../domain/widget-snapshot';
import { isRtl } from '../i18n';
import { Platform } from 'react-native';
import {
  endLiveActivity,
  publishWidgetSnapshot,
  showLiveActivity,
} from '../infrastructure/widget/widget';
import { useApp, useDayRecords } from './app-context';
import { useNow } from './clock';

/** Placeholder date while the app is still loading. */
const EPOCH = localDate('1970-01-01');

/**
 * Keeps the home-screen widgets current (NK-093): after Kıldım or Geri al,
 * a settings or language change, at start and at midnight. Written only
 * when the content changes; nothing is logged.
 */
export function WidgetSync() {
  const app = useApp();
  const ready = app.status === 'ready' ? app : null;
  const { t, i18n } = useTranslation();
  const now = useNow();
  const today = ready?.schedule.today(now) ?? EPOCH;
  const records = useDayRecords(ready?.records ?? null, today);
  const json = useMemo(() => {
    if (!ready || records.status !== 'ready') return null;
    const { settings, schedule } = ready;
    const language = i18n.language;
    return JSON.stringify(
      buildWidgetSnapshot({
        today,
        timeZone: schedule.timeZone,
        day: schedule.day,
        recordedToday: records.prayers.size,
        rtl: isRtl(settings.language),
        labels: {
          app: t('app.name'),
          next: t('widget.next'),
          today: t('home.today'),
          open: t('widget.open'),
        },
        prayerName: (prayer) => t(`prayers.${prayer}`),
        formatTime: (instant) =>
          clockTime(instant, settings.timeZone, settings.timeFormat, language),
      }),
    );
  }, [ready, today, records, t, i18n.language]);
  useEffect(() => {
    if (json) publishWidgetSnapshot(json);
  }, [json]);
  return null;
}

/**
 * iPhone Live Activity of the current prayer (NK-110), when turned on in
 * Bildirimler: started or updated while a prayer is active and not yet
 * recorded, ended after Kıldım, between prayers and when turned off.
 */
export function LiveActivitySync() {
  const app = useApp();
  const ready = app.status === 'ready' ? app : null;
  const { t, i18n } = useTranslation();
  const now = useNow();
  const period = ready?.schedule.active(now) ?? null;
  const date =
    period?.kind === 'prayer'
      ? period.date
      : (ready?.schedule.today(now) ?? EPOCH);
  const records = useDayRecords(ready?.records ?? null, date);
  const periodKey =
    period?.kind === 'prayer'
      ? `${period.date}|${period.prayer}|${period.end?.getTime()}`
      : 'none';
  const enabled =
    Platform.OS === 'ios' && !!ready?.settings.notifications.liveActivity;
  const json = useMemo(() => {
    if (!ready || !period || !enabled || records.status !== 'ready')
      return null;
    const text = activePrayerText(t, period, i18n.language);
    const content = liveActivityContent({
      period,
      recorded: period.kind === 'prayer' && records.prayers.has(period.prayer),
      title: text?.title ?? '',
      subtitle: text?.detailParts.before.trim() ?? '',
      rtl: isRtl(ready.settings.language),
    });
    return content ? JSON.stringify(content) : '';
    // `period` is a new object every tick; its key is what matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, enabled, records, t, i18n.language, periodKey]);
  useEffect(() => {
    if (Platform.OS !== 'ios' || json === null) return;
    if (json) showLiveActivity(json);
    else endLiveActivity();
  }, [json]);
  useEffect(() => {
    if (Platform.OS === 'ios' && ready && !enabled) endLiveActivity();
  }, [ready, enabled]);
  return null;
}
