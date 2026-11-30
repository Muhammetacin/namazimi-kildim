import { NavigationContext } from '@react-navigation/native';
import { useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { tokens } from '../theme/tokens';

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
  const focused = useScreenFocused();
  const root = useRef<View>(null);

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
          contentContainerStyle={styles.scroll}
          // A tap on a search result selects it at once, also while the
          // keyboard is open (otherwise the first tap only closes it).
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.content}>{children}</View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: tokens.colors.background },
  fill: { flex: 1 },
  scroll: {
    flexGrow: 1,
    alignItems: 'center',
    padding: tokens.spacing.md,
  },
  content: {
    width: '100%',
    maxWidth: tokens.contentWidth,
    gap: tokens.spacing.md,
  },
});
