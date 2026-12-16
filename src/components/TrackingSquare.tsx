import { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { prayerFeedback, useReducedMotion } from '../services/feedback';
import { tokens } from '../theme/tokens';

type Props = {
  label: string;
  recorded: boolean;
  onPress: () => void;
  disabled?: boolean;
  /** Haptic tap when marking; off for settings that reuse the circle. */
  feedback?: boolean;
};

/** Confirmation animation length (NK-086: at most 400 ms). */
export const CONFIRM_MS = 320;

export function TrackingSquare({
  label,
  recorded,
  onPress,
  disabled = false,
  feedback = true,
}: Props) {
  const reduced = useReducedMotion();
  // 0 → 1 while the circle fills and the tick appears.
  const fill = useRef(new Animated.Value(recorded ? 1 : 0)).current;
  const previous = useRef(recorded);
  useEffect(() => {
    const was = previous.current;
    previous.current = recorded;
    if (was === recorded) return;
    if (!recorded || reduced) {
      fill.setValue(recorded ? 1 : 0);
      return;
    }
    fill.setValue(0);
    Animated.timing(fill, {
      toValue: 1,
      duration: CONFIRM_MS,
      useNativeDriver: false,
    }).start();
  }, [recorded, reduced, fill]);

  const scale = fill.interpolate({
    inputRange: [0, 0.6, 1],
    outputRange: [0.3, 1.15, 1],
  });
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked: recorded, disabled }}
      aria-checked={recorded}
      aria-disabled={disabled}
      disabled={disabled}
      onPress={() => {
        if (!recorded && feedback) prayerFeedback.confirm();
        onPress();
      }}
      style={styles.target}
    >
      <View style={[styles.square, !recorded && styles.open]}>
        {recorded && (
          <Animated.View
            testID="tracking-fill"
            style={[styles.fill, { opacity: fill, transform: [{ scale }] }]}
          >
            <Animated.Text style={styles.mark}>✓</Animated.Text>
          </Animated.View>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  target: {
    minWidth: tokens.touchTarget,
    minHeight: tokens.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  square: {
    width: 28,
    height: 28,
    // Round boxes (owner feedback 2026-11-30).
    borderRadius: 14,
    backgroundColor: tokens.colors.inactive,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  open: {},
  fill: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 14,
    backgroundColor: tokens.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mark: { color: tokens.colors.white, fontWeight: '600' },
});
