import { Pressable, StyleSheet, Text } from 'react-native';
import { tokens } from '../theme/tokens';

type Props = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  /** `danger`: red, destructive; `secondary`: light emerald (Abdest al). */
  tone?: 'primary' | 'danger' | 'secondary';
};

export function Button({
  label,
  onPress,
  disabled = false,
  tone = 'primary',
}: Props) {
  const labelStyle = [
    styles.label,
    tone === 'secondary' && styles.secondaryLabel,
    disabled && styles.disabledLabel,
  ];
  const buttonStyle = [
    styles.button,
    tone === 'danger' && styles.danger,
    tone === 'secondary' && styles.secondary,
    disabled && styles.disabled,
  ];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      aria-disabled={disabled}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [...buttonStyle, pressed && styles.pressed]}
    >
      <Text style={labelStyle}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: tokens.touchTarget,
    backgroundColor: tokens.colors.primary,
    borderRadius: tokens.radius.small,
    padding: tokens.spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  danger: { backgroundColor: tokens.colors.danger },
  secondary: {
    backgroundColor: tokens.colors.emeraldSoft,
    borderWidth: 1.5,
    borderColor: tokens.colors.emerald,
  },
  secondaryLabel: { color: tokens.colors.emerald },
  disabled: { backgroundColor: tokens.colors.inactive },
  pressed: { opacity: 0.85 },
  label: {
    color: tokens.colors.white,
    fontSize: tokens.typography.body,
    fontWeight: '600',
  },
  disabledLabel: { color: tokens.colors.text },
});
