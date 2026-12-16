import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { confirmTap } from '../infrastructure/haptics/haptics';

/** Haptic confirmation for Kıldım and the tracking circles (NK-086). */
export const prayerFeedback = { confirm: confirmTap };

/**
 * True while the system setting "reduce motion" is on: then a state change
 * is shown at once instead of animated (NK-086).
 */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => {
        if (active) setReduced(value);
      })
      .catch(() => undefined);
    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      setReduced,
    );
    return () => {
      active = false;
      subscription?.remove();
    };
  }, []);
  return reduced;
}
