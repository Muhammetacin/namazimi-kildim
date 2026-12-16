import { Pressable, View } from 'react-native';
import { tokens } from '../theme/tokens';
import { makeStyles, useColors } from '../theme/theme';
import { useLayoutRtl } from './direction';
import { SvgIcon } from './SvgIcon';

/**
 * ‹ or › as a drawn chevron in a 48 pt target (back = previous). Follows the
 * reading direction: in Arabic "previous" points right.
 */
export function ArrowButton({
  direction,
  label,
  onPress,
  disabled = false,
}: {
  direction: 'previous' | 'next';
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  const styles = useStyles();
  const colors = useColors();
  const rtl = useLayoutRtl();
  // The chevron icon points right; previous points left in LTR.
  const mirrored = (direction === 'previous') !== rtl;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      aria-disabled={disabled}
      disabled={disabled}
      onPress={onPress}
      style={[styles.arrow, disabled && styles.disabled]}
    >
      <View style={mirrored ? styles.mirror : undefined}>
        <SvgIcon name="chevron" size={24} color={colors.text} />
      </View>
    </Pressable>
  );
}

const useStyles = makeStyles((c) => ({
  arrow: {
    minWidth: tokens.touchTarget,
    minHeight: tokens.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: { opacity: 0.3 },
  mirror: { transform: [{ scaleX: -1 }] },
}));
