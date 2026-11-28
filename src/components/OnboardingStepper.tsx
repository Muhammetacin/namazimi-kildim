import { StyleSheet, Text, View } from 'react-native';
import { tokens } from '../theme/tokens';
import { normalizeStep } from './stepper-state';

type Props = { steps: readonly string[]; current: number };

export function OnboardingStepper({ steps, current }: Props) {
  if (steps.length === 0) return null;
  const active = normalizeStep(current, steps.length);

  return (
    <View style={styles.row}>
      {steps.map((label, index) => {
        const isActive = index === active;
        const isDone = index < active;
        return (
          <View key={index} style={styles.step}>
            <View style={styles.track}>
              <View style={[styles.line, index === 0 && styles.hidden]} />
              <View
                style={[
                  styles.circle,
                  isDone && styles.circleDone,
                  isActive && styles.circleActive,
                ]}
              >
                <Text
                  accessibilityLabel={`${index + 1}. ${label}`}
                  accessibilityState={{ selected: isActive }}
                  style={[
                    styles.number,
                    isDone && styles.numberDone,
                    isActive && styles.numberActive,
                  ]}
                >
                  {index + 1}
                </Text>
              </View>
              <View
                style={[
                  styles.line,
                  index === steps.length - 1 && styles.hidden,
                ]}
              />
            </View>
            <Text style={[styles.label, isActive && styles.labelActive]}>
              {label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  step: { flex: 1, alignItems: 'center', gap: tokens.spacing.xs },
  track: { flexDirection: 'row', alignItems: 'center', width: '100%' },
  line: { flex: 1, height: 1, backgroundColor: tokens.colors.stepLine },
  hidden: { opacity: 0 },
  circle: {
    minWidth: 32,
    minHeight: 32,
    borderRadius: 16,
    borderWidth: 1.5,
    paddingHorizontal: tokens.spacing.xs,
    borderColor: tokens.colors.stepBorder,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: tokens.colors.background,
  },
  circleDone: {
    backgroundColor: tokens.colors.progress,
    borderColor: tokens.colors.progress,
  },
  circleActive: {
    backgroundColor: tokens.colors.primary,
    borderColor: tokens.colors.primary,
  },
  number: { color: tokens.colors.muted, fontWeight: '600' },
  numberDone: { color: tokens.colors.primary },
  numberActive: { color: tokens.colors.white },
  label: {
    color: tokens.colors.muted,
    fontSize: tokens.typography.caption,
    textAlign: 'center',
  },
  labelActive: { color: tokens.colors.primary, fontWeight: '600' },
});
