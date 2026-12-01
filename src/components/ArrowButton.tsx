import { Pressable, StyleSheet, View } from 'react-native';
import { tokens } from '../theme/tokens';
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
        <SvgIcon name="chevron" size={24} color={tokens.colors.text} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  arrow: {
    minWidth: tokens.touchTarget,
    minHeight: tokens.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: { opacity: 0.3 },
  mirror: { transform: [{ scaleX: -1 }] },
});
