import { parseLocalDate, type LocalDate } from '../domain/local-date';
import { isStorageError, type OnboardingState, type Storage } from './storage';

export type OnboardingRepository = {
  /** Unreadable or missing state counts as not completed. */
  get(): Promise<OnboardingState>;
  /** `startedOn`: today, the first day that is tracked (NK-104). */
  complete(startedOn?: LocalDate): Promise<void>;
  /** Remembers that the "tap a circle" tip was closed (NK-089). */
  dismissTrackerHint(): Promise<void>;
};

export function createOnboardingRepository(
  storage: Storage,
): OnboardingRepository {
  const repository: OnboardingRepository = {
    async get() {
      try {
        const raw = await storage.readOnboarding();
        const value =
          typeof raw === 'object' && raw !== null
            ? (raw as Record<string, unknown>)
            : {};
        const startedOn = parseLocalDate(value.startedOn);
        return {
          completed: value.completed === true,
          trackerHintSeen: value.trackerHintSeen === true,
          ...(startedOn ? { startedOn } : {}),
        };
      } catch (error) {
        if (isStorageError(error) && error.kind === 'corrupt') {
          return { completed: false };
        }
        throw error;
      }
    },
    complete: (startedOn) =>
      storage.writeOnboarding({
        completed: true,
        ...(startedOn ? { startedOn } : {}),
      }),
    async dismissTrackerHint() {
      // Keep the start date; only the tip changes.
      const current = await repository.get().catch(() => null);
      await storage.writeOnboarding({
        completed: true,
        trackerHintSeen: true,
        ...(current?.startedOn ? { startedOn: current.startedOn } : {}),
      });
    },
  };
  return repository;
}
