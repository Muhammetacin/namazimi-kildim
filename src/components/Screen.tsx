import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { tokens } from '../theme/tokens';

export function Screen({ children }: { children: ReactNode }) {
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        // A tap on a search result selects it at once, also while the
        // keyboard is open (otherwise the first tap only closes it).
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.content}>{children}</View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: tokens.colors.background },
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
