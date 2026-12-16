import { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { prayerFeedback, useReducedMotion } from '../services/feedback';
import { tokens } from '../theme/tokens';
import { makeStyles } from '../theme/theme';

type Props = {
  label: string;
  recorded: boolean;
  onPress: () => void;
  disabled?: boolean;
  /** Haptic tap when marking; off for settings that reuse the circle. */
  feedback?: boolean;
  /** Open ring with "+", so an empty circle looks tappable (NK-089). */
  inviting?: boolean;
};

/** Confirmation animation length (NK-086: at most 400 ms). */
export const CONFIRM_MS = 320;

export function TrackingSquare({
  label,
  recorded,
  onPress,
  disabled = false,
  feedback = true,
  inviting = false,
}: Props) {
  const styles = useStyles();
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
      <View
        style={[
          styles.square,
          recorded && styles.done,
          !recorded && inviting && styles.open,
        ]}
        testID={!recorded && inviting ? 'tracking-open' : undefined}
      >
        {!recorded && inviting && (
          <Text
            style={styles.plus}
            importantForAccessibility="no"
            accessibilityElementsHidden
          >
            +
          </Text>
        )}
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

const useStyles = makeStyles((c) => ({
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
    backgroundColor: c.inactive,
    // Visible against paper and cards: 3 : 1 for controls (NK-101).
    borderWidth: 1.5,
    borderColor: c.emptyRing,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  done: { borderColor: c.primary },
  // Muted ring (4.5 : 1 on paper) on the page colour instead of a filled
  // disc, with a "+": tapping marks a missed prayer (NK-089).
  open: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: c.muted,
  },
  plus: {
    color: c.muted,
    fontSize: 16,
    lineHeight: 18,
    fontWeight: '600',
  },
  fill: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 14,
    backgroundColor: c.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mark: { color: c.white, fontWeight: '600' },
}));
