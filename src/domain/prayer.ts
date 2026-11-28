/** The five daily prayers in chronological order. Sunrise is not a prayer. */
export const PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;

export type PrayerId = (typeof PRAYERS)[number];

export function isPrayerId(value: unknown): value is PrayerId {
  return (
    typeof value === 'string' && (PRAYERS as readonly string[]).includes(value)
  );
}

export function comparePrayers(a: PrayerId, b: PrayerId): number {
  return PRAYERS.indexOf(a) - PRAYERS.indexOf(b);
}
