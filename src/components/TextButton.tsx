import { Pressable, StyleSheet, Text } from 'react-native';
import { tokens } from '../theme/tokens';

/** Muted secondary action ("Şimdilik atla"). */
export function TextButton({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={styles.button}
    >
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: tokens.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { color: tokens.colors.muted, fontSize: 15 },
});
