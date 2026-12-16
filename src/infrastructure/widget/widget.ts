import { PrayerWidget } from '../../../modules/prayer-widget';

/** Hands the snapshot to the home-screen widgets (NK-093). */
export function publishWidgetSnapshot(json: string): void {
  try {
    PrayerWidget?.update(json);
  } catch {
    // A widget that cannot be refreshed must never break the app.
  }
}
