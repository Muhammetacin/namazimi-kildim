import { useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { clockTime } from '../components/home-text';
import { localDate } from '../domain/local-date';
import { buildWidgetSnapshot } from '../domain/widget-snapshot';
import { isRtl } from '../i18n';
import { publishWidgetSnapshot } from '../infrastructure/widget/widget';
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
