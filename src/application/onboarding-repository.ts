import { isStorageError, type OnboardingState, type Storage } from './storage';

export type OnboardingRepository = {
  /** Unreadable or missing state counts as not completed. */
  get(): Promise<OnboardingState>;
  complete(): Promise<void>;
  /** Remembers that the "tap a circle" tip was closed (NK-089). */
  dismissTrackerHint(): Promise<void>;
};

export function createOnboardingRepository(
  storage: Storage,
): OnboardingRepository {
  return {
    async get() {
      try {
        const raw = await storage.readOnboarding();
        const value =
          typeof raw === 'object' && raw !== null
            ? (raw as Record<string, unknown>)
            : {};
        return {
          completed: value.completed === true,
          trackerHintSeen: value.trackerHintSeen === true,
        };
      } catch (error) {
        if (isStorageError(error) && error.kind === 'corrupt') {
          return { completed: false };
        }
        throw error;
      }
    },
    complete: () => storage.writeOnboarding({ completed: true }),
    dismissTrackerHint: () =>
      storage.writeOnboarding({ completed: true, trackerHintSeen: true }),
  };
}
