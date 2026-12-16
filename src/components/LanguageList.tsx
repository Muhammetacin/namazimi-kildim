import { Pressable, Text, View } from 'react-native';
import type { Language } from '../domain/settings';
import { tokens } from '../theme/tokens';
import { makeStyles } from '../theme/theme';
import { LanguageFlag } from './LanguageFlag';
import { LANGUAGE_OPTIONS } from './languages';

type Props = { value: Language; onChange: (language: Language) => void };

/**
 * Flag cards in two columns, so all languages fit without scrolling; the
 * selected card has a check and an emerald border (NK-045).
 */
export function LanguageList({ value, onChange }: Props) {
  const styles = useStyles();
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

const useStyles = makeStyles((c) => ({
  list: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  card: {
    flexGrow: 1,
    flexBasis: '40%',
    minHeight: tokens.touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: tokens.radius.card,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: c.card,
  },
  selected: {
    borderColor: c.primary,
    backgroundColor: c.activeRow,
  },
  left: { flexDirection: 'row', alignItems: 'center', gap: 10, flexShrink: 1 },
  name: {
    flexShrink: 1,
    color: c.text,
    fontSize: tokens.typography.body,
  },
  check: {
    color: c.primary,
    fontSize: tokens.typography.body,
    fontWeight: '700',
  },
}));
