import type { ReactNode } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { tokens } from '../theme/tokens';
import { Chevron } from './Chevron';

/** Uppercase section heading ("KONUM") with even spacing (v1.3). */
export function SectionHeading({ children }: { children: string }) {
  const { i18n } = useTranslation();
  return (
    <Text accessibilityRole="header" style={styles.heading}>
      {children.toLocaleUpperCase(i18n.language)}
    </Text>
  );
}

/** Below this width a select moves under its label instead of shrinking it. */
export const NARROW_WIDTH = 360;

/**
 * Label on the start side, a control on the end side. `select` rows stack
 * on narrow phones (< 360 pt), so labels never wrap or shrink (v1.3).
 */
export function SettingRow({
  label,
  detail,
  select = false,
  children,
}: {
  label: string;
  detail?: string;
  select?: boolean;
  children?: ReactNode;
}) {
  const { width } = useWindowDimensions();
  const stacked = select && width < NARROW_WIDTH;
  return (
    <View style={[styles.row, stacked && styles.stacked]}>
      <View style={stacked ? styles.stackedText : styles.text}>
        <Text style={styles.label} numberOfLines={children ? 1 : undefined}>
          {label}
        </Text>
        {detail ? <Text style={styles.detail}>{detail}</Text> : null}
      </View>
      {stacked ? (
        <View style={styles.stackedControl}>{children}</View>
      ) : (
        children
      )}
    </View>
  );
}

/** Whole-row link with "›" (Konum, Bildirim tercihleri). */
export function LinkRow({
  label,
  detail,
  onPress,
}: {
  label: string;
  detail?: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      // Native screen readers get one combined label. On the web the name
      // comes from the visible text (axe: label-content-name-mismatch).
      accessibilityLabel={
        Platform.OS === 'web'
          ? undefined
          : detail
            ? `${label}, ${detail}`
            : label
      }
      onPress={onPress}
      style={styles.row}
    >
      <View style={styles.text}>
        <Text style={styles.label}>{label}</Text>
        {detail ? <Text style={styles.detail}>{detail}</Text> : null}
      </View>
      <Chevron />
    </Pressable>
  );
}

/** Radio line (Bildirim zamanı). */
export function RadioRow({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ checked: selected }}
      aria-checked={selected}
      onPress={onPress}
      style={styles.row}
    >
      <Text style={[styles.label, styles.text]}>{label}</Text>
      <Text
        style={styles.radio}
        importantForAccessibility="no"
        accessibilityElementsHidden
        aria-hidden
      >
        {selected ? '●' : '○'}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  heading: {
    marginTop: tokens.spacing.sm,
    color: tokens.colors.muted,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 1.2,
  },
  row: {
    minHeight: tokens.touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: tokens.colors.rowBorder,
  },
  text: { flex: 1, gap: 2 },
  stacked: {
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 6,
    paddingVertical: 10,
  },
  stackedText: { gap: 2 },
  stackedControl: { alignSelf: 'stretch' },
  label: { color: tokens.colors.text, fontSize: 15 },
  detail: { color: tokens.colors.muted, fontSize: tokens.typography.small },
  radio: { color: tokens.colors.primary, fontSize: 16, paddingHorizontal: 8 },
});
