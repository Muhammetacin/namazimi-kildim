import * as Haptics from 'expo-haptics';

/** Light tap on iOS and Android when a prayer is marked (NK-086). */
export function confirmTap(): void {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
    () => undefined,
  );
}
