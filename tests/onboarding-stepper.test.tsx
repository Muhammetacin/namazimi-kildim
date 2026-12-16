import {
  StyleSheet,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { OnboardingStepper } from '../src/components/OnboardingStepper';
import { onboardingSteps } from '../src/components/onboarding-navigation';
import { testI18n } from './support/i18n';
import { tokens } from '../src/theme/tokens';

jest.mock('../src/theme/theme', () =>
  jest.requireActual('./support/plain-theme').plainTheme(),
);

const labels = onboardingSteps.map((s) => testI18n.t(`onboarding.steps.${s}`));

type El = { props: { children?: unknown; style?: unknown } };

function flat(el: El) {
  return StyleSheet.flatten(
    el.props.style as StyleProp<ViewStyle & TextStyle>,
  ) as ViewStyle & TextStyle;
}

function render(current: number) {
  const row = OnboardingStepper({
    steps: labels,
    current,
  }) as unknown as El;
  return (row.props.children as El[]).map((step) => {
    const [track, label] = step.props.children as El[];
    const circle = (track.props.children as El[])[1];
    return { circle, number: circle.props.children as El, label };
  });
}

test('the active step is emerald with a white number and a bold emerald label', () => {
  const active = render(1)[1];
  expect(flat(active.circle).backgroundColor).toBe(tokens.colors.primary);
  expect(flat(active.number).color).toBe(tokens.colors.white);
  expect(flat(active.label)).toMatchObject({
    color: tokens.colors.primary,
    fontWeight: '600',
  });
});

test('completed steps use the light green fill with an emerald number', () => {
  const done = render(2)[0];
  expect(flat(done.circle).backgroundColor).toBe(tokens.colors.progress);
  expect(flat(done.number).color).toBe(tokens.colors.primary);
});

test('pending steps have a bordered paper circle and a muted number', () => {
  const pending = render(0)[2];
  expect(flat(pending.circle)).toMatchObject({
    backgroundColor: tokens.colors.background,
    borderColor: tokens.colors.stepBorder,
  });
  expect(flat(pending.number).color).toBe(tokens.colors.muted);
  expect(flat(pending.label).color).toBe(tokens.colors.muted);
});

test('an out-of-range step activates the last step', () => {
  const steps = render(99);
  expect(flat(steps[2].circle).backgroundColor).toBe(tokens.colors.primary);
  expect(flat(steps[1].circle).backgroundColor).toBe(tokens.colors.progress);
});

test('circles stay at least 32 points so large text can grow them', () => {
  expect(flat(render(0)[0].circle)).toMatchObject({
    minWidth: 32,
    minHeight: 32,
  });
});
