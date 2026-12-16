import { useEffect, useState } from 'react';
import {
  Platform,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import { tokens } from '../theme/tokens';
import { makeStyles, useColors } from '../theme/theme';

/** Landscape windows lower than this on a touch screen are phones. */
export const PHONE_LANDSCAPE_HEIGHT = 500;

/** True when a phone browser shows the app sideways (web only). */
export function isPhoneLandscape(
  width: number,
  height: number,
  touch: boolean,
): boolean {
  const landscape = width - height > 0;
  return touch && landscape && height < PHONE_LANDSCAPE_HEIGHT;
}

function useTouchScreen() {
  const [touch, setTouch] = useState(false);
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window.matchMedia !== 'function')
      return;
    const query = window.matchMedia('(pointer: coarse)');
    setTouch(query.matches);
    const change = (event: MediaQueryListEvent) => setTouch(event.matches);
    query.addEventListener?.('change', change);
    return () => query.removeEventListener?.('change', change);
  }, []);
  return touch;
}

/**
 * The app is portrait only (owner decision 2026-11-30). The native apps are
 * locked in app.json and the installed PWA by its manifest; a phone browser
 * cannot be locked, so a sideways phone shows this notice instead.
 */
export function RotateNotice() {
  const styles = useStyles();
  const colors = useColors();
  const { t } = useTranslation();
  const { width, height } = useWindowDimensions();
  const touch = useTouchScreen();
  if (Platform.OS !== 'web' || !isPhoneLandscape(width, height, touch))
    return null;
  return (
    <View
      style={styles.overlay}
      accessibilityRole="alert"
      accessibilityViewIsModal
    >
      <Svg width={64} height={64} viewBox="0 0 24 24" aria-hidden>
        <Rect
          x={7}
          y={2}
          width={10}
          height={18}
          rx={2}
          fill="none"
          stroke={colors.primary}
          strokeWidth={1.6}
        />
        <Path
          d="M3 14a9 9 0 0 0 5 7m-1 0h1v-1"
          fill="none"
          stroke={colors.primary}
          strokeWidth={1.6}
          strokeLinecap="round"
        />
      </Svg>
      <Text style={styles.title}>{t('orientation.title')}</Text>
      <Text style={styles.body}>{t('orientation.body')}</Text>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 100,
    alignItems: 'center',
    justifyContent: 'center',
    gap: tokens.spacing.sm,
    padding: tokens.spacing.lg,
    backgroundColor: c.background,
  },
  title: {
    color: c.text,
    fontSize: 20,
    fontWeight: '600',
    textAlign: 'center',
  },
  body: { color: c.muted, fontSize: 14, textAlign: 'center' },
}));
