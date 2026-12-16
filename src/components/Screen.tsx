import { NavigationContext } from '@react-navigation/native';
import { useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { tokens } from '../theme/tokens';
import { makeStyles } from '../theme/theme';
import { useFit } from './fit';

/**
 * True while the surrounding screen is the visible one. Outside a navigator
 * (tests) a screen counts as focused.
 */
function useScreenFocused(): boolean {
  const navigation = useContext(NavigationContext);
  const [focused, setFocused] = useState(() => navigation?.isFocused() ?? true);
  useEffect(() => {
    if (!navigation) return;
    setFocused(navigation.isFocused());
    const offFocus = navigation.addListener('focus', () => setFocused(true));
    const offBlur = navigation.addListener('blur', () => setFocused(false));
    return () => {
      offFocus();
      offBlur();
    };
  }, [navigation]);
  return focused;
}

export function Screen({ children }: { children: ReactNode }) {
  const styles = useStyles();
  const focused = useScreenFocused();
  const root = useRef<View>(null);
  const fit = useFit();
  // The scroll view's own height: the content is at least this tall, so
  // FitBox and Spacer share out a definite height on every platform.
  const [viewport, setViewport] = useState(0);

  // Web: tabs and stack screens stay mounted but hidden (aria-hidden). Make
  // a hidden screen inert, so the keyboard and screen readers cannot reach
  // its buttons (axe: aria-hidden-focus, NK-067).
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const node = root.current as unknown as HTMLElement | null;
    if (!node?.toggleAttribute) return;
    node.toggleAttribute('inert', !focused);
  }, [focused]);

  return (
    <SafeAreaView style={styles.safe}>
      <View ref={root} style={styles.fill}>
        <ScrollView
          onLayout={(event) => setViewport(event.nativeEvent.layout.height)}
          // The content fills the window; it scrolls only when it cannot
          // fit (very large text, tiny windows: owner decision 2026-11-30).
          contentContainerStyle={[
            styles.scroll,
            { padding: fit.padding },
            viewport > 0 && { minHeight: viewport },
          ]}
          // A tap on a search result selects it at once, also while the
          // keyboard is open (otherwise the first tap only closes it).
          keyboardShouldPersistTaps="handled"
        >
          <View style={[styles.content, { gap: fit.gap }]}>{children}</View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const useStyles = makeStyles((c) => ({
  safe: { flex: 1, backgroundColor: c.background },
  fill: { flex: 1 },
  scroll: {
    flexGrow: 1,
    alignItems: 'center',
  },
  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: tokens.contentWidth,
  },
}));
