import { Pressable, Text } from 'react-native';
import { tokens } from '../theme/tokens';
import { makeStyles } from '../theme/theme';

type Props = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  /** `danger`: red, destructive; `water`: turquoise (Abdestimi aldım). */
  tone?: 'primary' | 'danger' | 'water';
};

export function Button({
  label,
  onPress,
  disabled = false,
  tone = 'primary',
}: Props) {
  const styles = useStyles();
  const labelStyle = [styles.label, disabled && styles.disabledLabel];
  const buttonStyle = [
    styles.button,
    tone === 'danger' && styles.danger,
    tone === 'water' && styles.water,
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
  disabled: { backgroundColor: c.inactive },
  pressed: { opacity: 0.85 },
  label: {
    color: c.white,
    fontSize: tokens.typography.body,
    fontWeight: '600',
  },
  disabledLabel: { color: c.text },
}));
