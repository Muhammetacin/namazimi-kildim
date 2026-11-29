import { useTranslation } from 'react-i18next';
import { OnboardingStepper } from './OnboardingStepper';
import { onboardingSteps } from './onboarding-navigation';

/** Dil · Konum · Başla stepper with translated labels (NK-013). */
export function OnboardingSteps({ current }: { current: number }) {
  const { t } = useTranslation();
  return (
    <OnboardingStepper
      steps={onboardingSteps.map((step) => t(`onboarding.steps.${step}`))}
      current={current}
    />
  );
}
