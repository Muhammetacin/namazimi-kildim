import { Pressable, Text } from 'react-native';
import { tokens } from '../theme/tokens';
import { makeStyles } from '../theme/theme';

/** Muted secondary action ("Şimdilik atla"). */
export function TextButton({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  const styles = useStyles();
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

const useStyles = makeStyles((c) => ({
  button: {
    minHeight: tokens.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { color: c.muted, fontSize: 15 },
}));
