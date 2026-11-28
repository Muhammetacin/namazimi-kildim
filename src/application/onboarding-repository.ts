import { isStorageError, type OnboardingState, type Storage } from './storage';

export type OnboardingRepository = {
  /** Unreadable or missing state counts as not completed. */
  get(): Promise<OnboardingState>;
  complete(): Promise<void>;
};

export function createOnboardingRepository(
  storage: Storage,
): OnboardingRepository {
  return {
    async get() {
      try {
        const raw = await storage.readOnboarding();
        const completed =
          typeof raw === 'object' &&
          raw !== null &&
          (raw as Record<string, unknown>).completed === true;
        return { completed };
      } catch (error) {
        if (isStorageError(error) && error.kind === 'corrupt') {
          return { completed: false };
        }
        throw error;
      }
    },
    complete: () => storage.writeOnboarding({ completed: true }),
  };
}
