import { requireOptionalNativeModule } from 'expo';

type PrayerWidgetModule = {
  /** Stores the snapshot JSON for the widgets and refreshes them. */
  update(json: string): void;
  /** iOS 16.2+: starts or updates the Live Activity (NK-110). */
  startActivity?(json: string): void;
  /** iOS: ends every Live Activity of the app. */
  endActivities?(): void;
};

/** iOS and Android; null on the web and in Jest. */
export const PrayerWidget =
  requireOptionalNativeModule<PrayerWidgetModule>('PrayerWidget');
