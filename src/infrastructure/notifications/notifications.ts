import * as Notifications from 'expo-notifications';
import { Linking, Platform } from 'react-native';
import { ExactAlarm } from '../../../modules/exact-alarm';
import type {
  NotificationPermission,
  NotificationPort,
  ScheduledReminder,
} from '../../application/reminders';
import type { NotificationSound } from '../../domain/settings';

/** Android channels: the sound of a channel cannot change after creation. */
const CHANNELS: Record<NotificationSound, string> = {
  soft: 'prayer-soft',
  default: 'prayer-default',
  silent: 'prayer-silent',
};

/** Bundled soft chime (assets/sounds/chime.wav, own synthesis). */
const CHIME = 'chime.wav';

export type ChannelNames = Record<NotificationSound, string>;

function mapPermission(
  result: Notifications.NotificationPermissionsStatus,
): NotificationPermission {
  if (
    result.granted ||
    result.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL
  )
    return 'granted';
  if (result.status === 'undetermined') return 'undetermined';
  return result.canAskAgain ? 'denied' : 'blocked';
}

/**
 * Local notifications with expo-notifications (iOS, Android). Pending
 * reminders are replaced as a whole; ids are `${date}|${prayer}|${kind}`.
 */
export function createNotificationPort(
  channelNames: () => ChannelNames,
): NotificationPort {
  let shown = false;
  async function ensureSetup() {
    if (!shown) {
      // Reminders also appear while the app is open.
      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowBanner: true,
          shouldShowList: true,
          shouldPlaySound: true,
          shouldSetBadge: false,
        }),
      });
      shown = true;
    }
    if (Platform.OS !== 'android') return;
    const names = channelNames();
    await Promise.all(
      (Object.keys(CHANNELS) as NotificationSound[]).map((sound) =>
        Notifications.setNotificationChannelAsync(CHANNELS[sound], {
          name: names[sound],
          importance:
            sound === 'silent'
              ? Notifications.AndroidImportance.LOW
              : Notifications.AndroidImportance.HIGH,
          sound:
            sound === 'soft' ? CHIME : sound === 'default' ? 'default' : null,
          vibrationPattern: sound === 'silent' ? null : [0, 250],
          lockscreenVisibility:
            Notifications.AndroidNotificationVisibility.PUBLIC,
        }),
      ),
    );
  }

  function content(
    item: ScheduledReminder,
  ): Notifications.NotificationContentInput {
    const sound =
      item.sound === 'soft'
        ? CHIME
        : item.sound === 'default'
          ? 'default'
          : false;
    return { title: item.title, body: item.body, sound };
  }

  return {
    async permission() {
      return mapPermission(await Notifications.getPermissionsAsync());
    },
    async requestPermission() {
      await ensureSetup(); // Android 13 asks only once a channel exists.
      return mapPermission(
        await Notifications.requestPermissionsAsync({
          ios: { allowAlert: true, allowSound: true, allowBadge: false },
        }),
      );
    },
    async exactAlarm() {
      if (Platform.OS !== 'android' || !ExactAlarm) return 'notNeeded';
      return ExactAlarm.canScheduleExactAlarms() ? 'granted' : 'denied';
    },
    async openExactAlarmSettings() {
      if (!ExactAlarm?.openSettings()) await Linking.openSettings();
    },
    async openAppSettings() {
      await Linking.openSettings();
    },
    async replaceAll(items) {
      await ensureSetup();
      await Notifications.cancelAllScheduledNotificationsAsync();
      for (const item of items) {
        await Notifications.scheduleNotificationAsync({
          identifier: item.id,
          content: content(item),
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: item.at,
            channelId: CHANNELS[item.sound],
          },
        });
      }
    },
  };
}
