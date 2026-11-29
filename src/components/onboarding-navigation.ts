import { normalizeStep } from './stepper-state';

/** i18n keys under `onboarding.steps`; labels come from the translations. */
export const onboardingSteps = ['language', 'location', 'start'] as const;

export function moveOnboarding(
  current: number,
  direction: 'back' | 'next',
): number | 'home' {
  const active = normalizeStep(current, onboardingSteps.length);
  const next = active + (direction === 'back' ? -1 : 1);
  return next < 0 || next >= onboardingSteps.length ? 'home' : next;
}
