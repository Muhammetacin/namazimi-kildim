import type { ActivePeriod } from './active-period';

/** What the iOS Live Activity shows (NK-110); texts already translated. */
export type LiveActivityContent = {
  /** One activity per prayer: `${date}|${prayer}`. */
  readonly key: string;
  readonly title: string;
  readonly subtitle: string;
  /** End of the prayer time, epoch milliseconds (countdown target). */
  readonly endsAt: number;
  readonly rtl: boolean;
};

/**
 * The Live Activity while a prayer is active and not yet recorded; null
 * otherwise (before Dhuhr, after Kıldım, no times known), which ends it.
 */
export function liveActivityContent(input: {
  period: ActivePeriod;
  recorded: boolean;
  title: string;
  subtitle: string;
  rtl: boolean;
}): LiveActivityContent | null {
  const { period } = input;
  if (period.kind !== 'prayer' || !period.end || input.recorded) return null;
  return {
    key: `${period.date}|${period.prayer}`,
    title: input.title,
    subtitle: input.subtitle,
    endsAt: period.end.getTime(),
    rtl: input.rtl,
  };
}
