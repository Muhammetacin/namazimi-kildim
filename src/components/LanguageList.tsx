import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Language } from '../domain/settings';
import { tokens } from '../theme/tokens';
import { LanguageFlag } from './LanguageFlag';
import { LANGUAGE_OPTIONS } from './languages';

type Props = { value: Language; onChange: (language: Language) => void };

/** Six flag cards; the selected card has a check and an emerald border (NK-045). */
export function LanguageList({ value, onChange }: Props) {
  return (
    <View style={styles.list} accessibilityRole="radiogroup">
      {LANGUAGE_OPTIONS.map((option) => {
        const selected = option.language === value;
        return (
          <Pressable
            key={option.language}
            testID={`language-${option.language}`}
            accessibilityRole="radio"
            accessibilityLabel={option.name}
            accessibilityLanguage={option.language}
            accessibilityState={{ checked: selected }}
            aria-checked={selected}
            onPress={() => onChange(option.language)}
            style={[styles.card, selected && styles.selected]}
          >
            <View style={styles.left}>
              <LanguageFlag countryCode={option.flag} label="" />
              <Text style={styles.name}>{option.name}</Text>
            </View>
            <Text
              style={styles.check}
              importantForAccessibility="no"
              accessibilityElementsHidden
              aria-hidden
            >
              {selected ? '✓' : ''}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 10 },
  card: {
    minHeight: tokens.touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: tokens.colors.border,
    borderRadius: tokens.radius.card,
    paddingVertical: 12,
    paddingHorizontal: 14,
    backgroundColor: tokens.colors.card,
  },
  selected: {
    borderColor: tokens.colors.primary,
    backgroundColor: tokens.colors.activeRow,
  },
  left: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  name: { color: tokens.colors.text, fontSize: tokens.typography.body },
  check: {
    color: tokens.colors.primary,
    fontSize: tokens.typography.body,
    fontWeight: '700',
  },
});
