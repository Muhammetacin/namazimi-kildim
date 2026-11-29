import { requireOptionalNativeModule } from 'expo';

type ExactAlarmModule = {
  canScheduleExactAlarms(): boolean;
  openSettings(): boolean;
};

/** Android only; null on iOS and the web. */
export const ExactAlarm =
  requireOptionalNativeModule<ExactAlarmModule>('ExactAlarm');
