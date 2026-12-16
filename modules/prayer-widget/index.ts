import { requireOptionalNativeModule } from 'expo';

type PrayerWidgetModule = {
  /** Stores the snapshot JSON for the widgets and refreshes them. */
  update(json: string): void;
};

/** iOS and Android; null on the web and in Jest. */
export const PrayerWidget =
  requireOptionalNativeModule<PrayerWidgetModule>('PrayerWidget');
