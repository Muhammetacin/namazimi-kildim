import type { ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { tokens } from '../theme/tokens';
import { Chevron } from './Chevron';

type Props = {
  title: string;
  detail: string;
  icon: ReactNode;
  onPress: () => void;
  /** Radio card (city); omitted for the action card (Konumumu kullan). */
  selected?: boolean;
  disabled?: boolean;
  testID?: string;
};

/** City and "Konumumu kullan" cards of v1.3, as wide as the search field. */
export function OptionCard({
  title,
  detail,
  icon,
  onPress,
  selected,
  disabled = false,
  testID,
}: Props) {
  const radio = selected !== undefined;
  return (
    <Pressable
      testID={testID}
      accessibilityRole={radio ? 'radio' : 'button'}
      // Native: one combined label; web: the name comes from the visible
      // text (axe: label-content-name-mismatch).
      accessibilityLabel={
        Platform.OS === 'web' ? undefined : `${title}, ${detail}`
      }
      accessibilityState={
        radio ? { checked: selected, disabled } : { disabled }
      }
      aria-checked={radio ? selected : undefined}
      aria-disabled={disabled}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.card,
        !radio && styles.action,
        selected && styles.selected,
        disabled && styles.disabled,
      ]}
    >
      {icon}
      <View style={styles.text}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.detail}>{detail}</Text>
      </View>
      {radio ? (
        <View style={[styles.radio, selected && styles.radioOn]}>
          {selected && <View style={styles.dot} />}
        </View>
      ) : (
        <Chevron />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: tokens.touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: tokens.colors.border,
    borderRadius: 14,
    paddingVertical: 13,
    paddingHorizontal: 14,
    backgroundColor: tokens.colors.card,
  },
  action: {
    borderColor: tokens.colors.inputBorder,
    backgroundColor: tokens.colors.activeRow,
  },
  selected: {
    borderColor: tokens.colors.cityActiveBorder,
    backgroundColor: tokens.colors.activeRow,
  },
  disabled: { opacity: 0.6 },
  text: { flex: 1, gap: 2 },
  title: { color: tokens.colors.text, fontSize: 15, fontWeight: '600' },
  detail: { color: tokens.colors.muted, fontSize: tokens.typography.small },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: tokens.colors.stepBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOn: { borderColor: tokens.colors.primary },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: tokens.colors.primary,
  },
});
