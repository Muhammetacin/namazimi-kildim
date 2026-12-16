import { Pressable, Text, View } from 'react-native';
import { makeStyles } from '../theme/theme';

type Option<T extends string> = { value: T; label: string };
type Props<T extends string> = {
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
};

/** Hafta / Ay / Yıl switch of Final Design v1.3. */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: Props<T>) {
  const styles = useStyles();
  return (
    <View style={styles.track} accessibilityRole="tablist">
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            aria-selected={selected}
            onPress={() => onChange(option.value)}
            style={[styles.item, selected && styles.selected]}
          >
            <Text style={[styles.label, selected && styles.selectedLabel]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  track: {
    flexDirection: 'row',
    backgroundColor: c.segment,
    borderRadius: 8,
    padding: 3,
    gap: 3,
  },
  item: {
    flex: 1,
    minHeight: 40,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selected: { backgroundColor: c.background },
  label: { color: c.text, fontSize: 14 },
  selectedLabel: { color: c.primary, fontWeight: '600' },
}));
