import { PrayerWidget } from '../../../modules/prayer-widget';

/** Hands the snapshot to the home-screen widgets (NK-093). */
export function publishWidgetSnapshot(json: string): void {
  try {
    PrayerWidget?.update(json);
  } catch {
    // A widget that cannot be refreshed must never break the app.
  }
}

/** Shows or updates the current prayer as an iOS Live Activity (NK-110). */
export function showLiveActivity(json: string): void {
  try {
    PrayerWidget?.startActivity?.(json);
  } catch {
    // Live Activities off in iOS settings or unsupported: ignore.
  }
}

/** Ends the Live Activity (after Kıldım, when the prayer time is over). */
export function endLiveActivity(): void {
  try {
    PrayerWidget?.endActivities?.();
  } catch {
    // Nothing to end.
  }
}
