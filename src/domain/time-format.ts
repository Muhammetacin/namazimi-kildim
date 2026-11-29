import type { TimeFormat } from './settings';

const cache = new Map<string, Intl.DateTimeFormat>();

function formatter(timeZone: string, timeFormat: TimeFormat, locale: string) {
  const key = `${timeZone}|${timeFormat}|${locale}`;
  let result = cache.get(key);
  if (!result) {
    // Latin digits in every language, also Arabic (owner decision NK-049).
    const tag = timeFormat === '24h' ? 'en-GB' : `${locale}-u-nu-latn`;
    result = new Intl.DateTimeFormat(tag, {
      timeZone,
      hour: timeFormat === '24h' ? '2-digit' : 'numeric',
      minute: '2-digit',
      hour12: timeFormat === '12h',
    });
    cache.set(key, result);
  }
  return result;
}

/**
 * Formats an instant as a clock time in the prayer location's time zone,
 * never the device's. 24h: always "HH:mm"; 12h: locale-dependent.
 */
export function formatClockTime(
  instant: Date,
  timeZone: string,
  timeFormat: TimeFormat,
  locale = 'tr',
): string {
  return formatter(timeZone, timeFormat, locale).format(instant);
}

/** Countdown as H:MM:SS (hours not padded), from milliseconds. */
export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
