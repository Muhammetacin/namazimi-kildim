import { Pressable, View } from 'react-native';
import { tokens } from '../theme/tokens';
import { makeStyles } from '../theme/theme';

type Props = {
  value: boolean;
  onChange: (value: boolean) => void;
  label: string;
  disabled?: boolean;
  testID?: string;
};

/** v1.3 toggle (41×24, emerald when on) with a 48 pt touch target. */
export function Toggle({
  value,
  onChange,
  label,
  disabled = false,
  testID,
}: Props) {
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value, disabled }}
      aria-checked={value}
      aria-disabled={disabled}
      disabled={disabled}
      onPress={() => onChange(!value)}
      style={styles.target}
      testID={testID}
    >
      <View
        style={[styles.track, value && styles.on, disabled && styles.disabled]}
      >
        <View style={styles.knob} />
      </View>
    </Pressable>
  );
}

const useStyles = makeStyles((c) => ({
  target: {
    minWidth: tokens.touchTarget,
    minHeight: tokens.touchTarget,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  track: {
    width: 41,
    height: 24,
    borderRadius: 15,
    padding: 3,
    backgroundColor: c.toggleOff,
    flexDirection: 'row',
    justifyContent: 'flex-start',
  },
  on: { backgroundColor: c.primary, justifyContent: 'flex-end' },
  disabled: { opacity: 0.5 },
  knob: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: c.white,
  },
}));
