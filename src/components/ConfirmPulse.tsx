import { useEffect, useRef, type ReactNode } from 'react';
import { Animated } from 'react-native';
import { useReducedMotion } from '../services/feedback';
import { CONFIRM_MS } from './TrackingSquare';

/**
 * A short grow-and-settle when `active` turns true, such as Kıldım after it
 * was pressed (NK-086). With "reduce motion" on, nothing moves.
 */
export function ConfirmPulse({
  active,
  children,
}: {
  active: boolean;
  children: ReactNode;
}) {
  const reduced = useReducedMotion();
  const scale = useRef(new Animated.Value(1)).current;
  const previous = useRef(active);
  useEffect(() => {
    const was = previous.current;
    previous.current = active;
    if (!active || was || reduced) return;
    Animated.sequence([
      Animated.timing(scale, {
        toValue: 1.04,
        duration: CONFIRM_MS / 2,
        useNativeDriver: false,
      }),
      Animated.timing(scale, {
        toValue: 1,
        duration: CONFIRM_MS / 2,
        useNativeDriver: false,
      }),
    ]).start();
  }, [active, reduced, scale]);
  return (
    <Animated.View style={{ transform: [{ scale }] }}>{children}</Animated.View>
  );
}
