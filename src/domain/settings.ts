import { decodeExcusePeriods, type ExcusePeriod } from './excuse';
import { isValidTimeZone } from './local-date';
import { PRAYERS, type PrayerId } from './prayer';

export const CALCULATION_METHODS = [
  'diyanet',
  'muslimWorldLeague',
  'isna',
  'egypt',
  'karachi',
] as const;
export const ASR_SCHOOLS = ['hanafi', 'standard'] as const;
/** `recommended` lets the calculation layer pick a rule for the latitude. */
export const HIGH_LATITUDE_RULES = [
  'recommended',
  'middleOfTheNight',
  'seventhOfTheNight',
  'twilightAngle',
] as const;
export const LANGUAGES = [
  'tr',
  'en',
  'nl',
  'fr',
  'de',
  'ar',
  'it',
  'es',
] as const;
export const TIME_FORMATS = ['24h', '12h'] as const;
/** Light, dark or following the system (NK-091). */
export const THEMES = ['system', 'light', 'dark'] as const;
export const NOTIFICATION_LEAD_MINUTES = [0, 5, 15, 30] as const;
export const NOTIFICATION_SOUNDS = ['soft', 'default', 'silent'] as const;

export type CalculationMethod = (typeof CALCULATION_METHODS)[number];
export type AsrSchool = (typeof ASR_SCHOOLS)[number];
export type HighLatitudeRule = (typeof HIGH_LATITUDE_RULES)[number];
export type Language = (typeof LANGUAGES)[number];
export type TimeFormat = (typeof TIME_FORMATS)[number];
export type Theme = (typeof THEMES)[number];
export type NotificationLeadMinutes =
  (typeof NOTIFICATION_LEAD_MINUTES)[number];
export type NotificationSound = (typeof NOTIFICATION_SOUNDS)[number];

/** Only the currently selected place; no location history is kept. */
export type LocationSetting = {
  readonly name: string;
  readonly latitude: number;
  readonly longitude: number;
  /** ISO 3166-1 alpha-2; selects regional Diyanet adjustments. */
  readonly countryCode?: string;
};

export type NotificationSettings = {
  readonly enabled: boolean;
  readonly prayers: Readonly<Record<PrayerId, boolean>>;
  readonly leadMinutes: NotificationLeadMinutes;
  readonly sound: NotificationSound;
  /** Remind 15 minutes before the period ends if the prayer is unrecorded. */
  readonly endReminder: boolean;
  /** iOS Live Activity of the current prayer (NK-110); off by default. */
  readonly liveActivity: boolean;
};

export type Settings = {
  readonly location: LocationSetting;
  readonly autoLocation: boolean;
  /** IANA time zone that defines the local date of records. */
  readonly timeZone: string;
  readonly method: CalculationMethod;
  readonly asrSchool: AsrSchool;
  readonly highLatitudeRule: HighLatitudeRule;
  readonly notifications: NotificationSettings;
  readonly language: Language;
  readonly timeFormat: TimeFormat;
  readonly theme: Theme;
  /** Excuse mode periods (NK-111); no reason is stored. */
  readonly excuse: readonly ExcusePeriod[];
};

/**
 * Defaults from Final Design v1.3, except Asr: `standard` (asr-i evvel)
 * matches the published Diyanet calendars (owner decision 2026-11-28).
 */
export const DEFAULT_SETTINGS: Settings = {
  location: {
    name: 'Evergem, Belçika',
    latitude: 51.113,
    longitude: 3.71,
    countryCode: 'BE',
  },
  autoLocation: false,
  timeZone: 'Europe/Brussels',
  method: 'diyanet',
  asrSchool: 'standard',
  highLatitudeRule: 'recommended',
  notifications: {
    enabled: true,
    prayers: { fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true },
    leadMinutes: 0,
    sound: 'soft',
    endReminder: false,
    liveActivity: false,
  },
  language: 'tr',
  timeFormat: '24h',
  theme: 'system',
  excuse: [],
};

export type SettingsIssue = { readonly field: string };

type Decoded<T> = { value: T; issues: SettingsIssue[] };

function oneOf<T>(
  options: readonly T[],
  value: unknown,
  fallback: T,
  field: string,
  issues: SettingsIssue[],
): T {
  if (options.includes(value as T)) return value as T;
  issues.push({ field });
  return fallback;
}

function bool(
  value: unknown,
  fallback: boolean,
  field: string,
  issues: SettingsIssue[],
): boolean {
  if (typeof value === 'boolean') return value;
  issues.push({ field });
  return fallback;
}

function record(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function finiteIn(value: unknown, limit: number): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    Math.abs(value) <= limit
  );
}

function decodeLocation(
  value: unknown,
  issues: SettingsIssue[],
): LocationSetting {
  const raw = record(value);
  const fallback = DEFAULT_SETTINGS.location;
  if (!raw) {
    issues.push({ field: 'location' });
    return fallback;
  }
  const name = typeof raw.name === 'string' ? raw.name.trim() : '';
  const countryCode = raw.countryCode;
  const validCountry =
    countryCode === undefined ||
    (typeof countryCode === 'string' && /^[A-Z]{2}$/.test(countryCode));
  const valid =
    validCountry &&
    name.length > 0 &&
    name.length <= 120 &&
    finiteIn(raw.latitude, 90) &&
    finiteIn(raw.longitude, 180);
  if (!valid) {
    issues.push({ field: 'location' });
    return fallback;
  }
  return {
    name,
    latitude: raw.latitude as number,
    longitude: raw.longitude as number,
    ...(countryCode === undefined
      ? {}
      : { countryCode: countryCode as string }),
  };
}

function decodeNotifications(
  value: unknown,
  issues: SettingsIssue[],
): NotificationSettings {
  const fallback = DEFAULT_SETTINGS.notifications;
  const raw = record(value);
  if (!raw) {
    issues.push({ field: 'notifications' });
    return fallback;
  }
  const rawPrayers = record(raw.prayers);
  if (!rawPrayers) issues.push({ field: 'notifications.prayers' });
  const prayers = Object.fromEntries(
    PRAYERS.map((prayer) => [
      prayer,
      rawPrayers
        ? bool(
            rawPrayers[prayer],
            fallback.prayers[prayer],
            `notifications.prayers.${prayer}`,
            issues,
          )
        : fallback.prayers[prayer],
    ]),
  ) as Record<PrayerId, boolean>;
  return {
    enabled: bool(
      raw.enabled,
      fallback.enabled,
      'notifications.enabled',
      issues,
    ),
    prayers,
    leadMinutes: oneOf(
      NOTIFICATION_LEAD_MINUTES,
      raw.leadMinutes,
      fallback.leadMinutes,
      'notifications.leadMinutes',
      issues,
    ),
    sound: oneOf(
      NOTIFICATION_SOUNDS,
      raw.sound,
      fallback.sound,
      'notifications.sound',
      issues,
    ),
    endReminder: bool(
      raw.endReminder,
      fallback.endReminder,
      'notifications.endReminder',
      issues,
    ),
    // Added in 3.11: older settings have none, which is no issue.
    liveActivity:
      raw.liveActivity === undefined
        ? fallback.liveActivity
        : bool(
            raw.liveActivity,
            fallback.liveActivity,
            'notifications.liveActivity',
            issues,
          ),
  };
}

/**
 * Decodes an untrusted value field by field. Invalid or missing fields fall
 * back to the default and are reported, so callers can either reject the
 * value (when saving) or recover what is still valid (when loading).
 */
export function decodeSettings(value: unknown): Decoded<Settings> {
  const issues: SettingsIssue[] = [];
  const raw = record(value);
  if (!raw) {
    return { value: DEFAULT_SETTINGS, issues: [{ field: 'settings' }] };
  }
  const d = DEFAULT_SETTINGS;
  const timeZone = isValidTimeZone(raw.timeZone)
    ? raw.timeZone
    : (issues.push({ field: 'timeZone' }), d.timeZone);
  return {
    value: {
      location: decodeLocation(raw.location, issues),
      autoLocation: bool(
        raw.autoLocation,
        d.autoLocation,
        'autoLocation',
        issues,
      ),
      timeZone,
      method: oneOf(
        CALCULATION_METHODS,
        raw.method,
        d.method,
        'method',
        issues,
      ),
      asrSchool: oneOf(
        ASR_SCHOOLS,
        raw.asrSchool,
        d.asrSchool,
        'asrSchool',
        issues,
      ),
      highLatitudeRule: oneOf(
        HIGH_LATITUDE_RULES,
        raw.highLatitudeRule,
        d.highLatitudeRule,
        'highLatitudeRule',
        issues,
      ),
      notifications: decodeNotifications(raw.notifications, issues),
      language: oneOf(LANGUAGES, raw.language, d.language, 'language', issues),
      timeFormat: oneOf(
        TIME_FORMATS,
        raw.timeFormat,
        d.timeFormat,
        'timeFormat',
        issues,
      ),
      // Settings saved before 3.0 have no theme: the default, no issue.
      theme:
        raw.theme === undefined
          ? d.theme
          : oneOf(THEMES, raw.theme, d.theme, 'theme', issues),
      // Before 3.x there were no excuse periods; malformed ones are dropped.
      excuse: decodeExcusePeriods(raw.excuse),
    },
    issues,
  };
}
