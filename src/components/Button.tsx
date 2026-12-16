import { Pressable, Text } from 'react-native';
import { tokens } from '../theme/tokens';
import { makeStyles } from '../theme/theme';

type Props = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  /**
   * `danger`: red, destructive; `water`: turquoise (Abdestimi aldım);
   * `success`: a finished action, light green with emerald text (NK-103).
   */
  tone?: 'primary' | 'danger' | 'water' | 'success';
  testID?: string;
};

export function Button({
  label,
  onPress,
  disabled = false,
  tone = 'primary',
  testID,
}: Props) {
  const styles = useStyles();
  const success = tone === 'success';
  const labelStyle = [
    styles.label,
    disabled && !success && styles.disabledLabel,
    success && styles.successLabel,
  ];
  const buttonStyle = [
    styles.button,
    tone === 'danger' && styles.danger,
    tone === 'water' && styles.water,
    disabled && !success && styles.disabled,
    success && styles.success,
  ];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      aria-disabled={disabled}
      disabled={disabled}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [...buttonStyle, pressed && styles.pressed]}
    >
      <Text style={labelStyle}>{label}</Text>
    </Pressable>
  );
}

const useStyles = makeStyles((c) => ({
  button: {
    minHeight: tokens.touchTarget,
    backgroundColor: c.primary,
    borderRadius: tokens.radius.small,
    padding: tokens.spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  danger: { backgroundColor: c.danger },
  water: { backgroundColor: c.water },
  // Clearly passive: an outline, no fill, so it does not look like a card
  // or a filled button (NK-109).
  disabled: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: c.emptyRing,
  },
  pressed: { opacity: 0.85 },
  label: {
    color: c.white,
    fontSize: tokens.typography.body,
    fontWeight: '600',
  },
  disabledLabel: { color: c.muted },
  success: {
    backgroundColor: c.activeRow,
    borderWidth: 1,
    borderColor: c.activeRowBorder,
  },
  successLabel: { color: c.primary },
}));
