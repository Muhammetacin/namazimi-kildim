import type {
  ExactAlarmState,
  NotificationPermission,
  NotificationPort,
  ScheduledReminder,
} from '../../src/application/reminders';

/** In-memory notification platform for tests. */
export function createFakeNotifications(
  initial: NotificationPermission = 'undetermined',
  answer: NotificationPermission = 'granted',
) {
  const state = {
    permission: initial,
    exact: 'notNeeded' as ExactAlarmState,
    pending: [] as ScheduledReminder[],
    requests: 0,
    openedSettings: 0,
    openedExact: 0,
    replaceCalls: 0,
  };
  const port: NotificationPort = {
    permission: async () => state.permission,
    async requestPermission() {
      state.requests += 1;
      state.permission = answer;
      return answer;
    },
    exactAlarm: async () => state.exact,
    async openExactAlarmSettings() {
      state.openedExact += 1;
    },
    async openAppSettings() {
      state.openedSettings += 1;
    },
    async replaceAll(items) {
      state.replaceCalls += 1;
      state.pending = [...items];
    },
  };
  return { port, state };
}
