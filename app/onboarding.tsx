import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text } from 'react-native';
import { Button } from '../src/components/Button';
import { OnboardingStepper } from '../src/components/OnboardingStepper';
import { Screen } from '../src/components/Screen';
import { tokens } from '../src/theme/tokens';
import {
  moveOnboarding,
  onboardingSteps,
} from '../src/components/onboarding-navigation';

export default function Onboarding() {
  const router = useRouter();
  const { t } = useTranslation();
  const [current, setCurrent] = useState(0);
  const labels = onboardingSteps.map((step) => t(`onboarding.steps.${step}`));

  function move(direction: 'back' | 'next') {
    const next = moveOnboarding(current, direction);
    if (next === 'home') router.replace('/');
    else setCurrent(next);
  }

  return (
    <Screen>
      <OnboardingStepper steps={labels} current={current} />
      <Text accessibilityRole="header" style={styles.heading}>
        {labels[current]}
      </Text>
      <Button label={t('common.back')} onPress={() => move('back')} />
      <Button
        label={
          current === onboardingSteps.length - 1
            ? t('common.finish')
            : t('common.next')
        }
        onPress={() => move('next')}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: {
    color: tokens.colors.text,
    fontSize: tokens.typography.heading,
  },
});
