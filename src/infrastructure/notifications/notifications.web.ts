import type { NotificationPort } from '../../application/reminders';
import type { ChannelNames } from './notifications';

/**
 * Web (PWA): no local reminders. Scheduled notifications in browsers need
 * web push with a server, which conflicts with "no account, no cloud"
 * (owner decision 2026-11-29, docs/pwa-notifications.md).
 */
export function createNotificationPort(
  // Same signature as the native adapter.
  _channelNames: () => ChannelNames,
): NotificationPort {
  const none = async () => undefined;
  return {
    permission: async () => 'unsupported',
    requestPermission: async () => 'unsupported',
    exactAlarm: async () => 'notNeeded',
    openExactAlarmSettings: none,
    openAppSettings: none,
    replaceAll: none,
  };
}
