import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { tokens } from '../theme/tokens';
import { chevrons, useLayoutRtl } from './direction';

/** Uppercase section heading ("KONUM") with even spacing (v1.3). */
export function SectionHeading({ children }: { children: string }) {
  const { i18n } = useTranslation();
  return (
    <Text accessibilityRole="header" style={styles.heading}>
      {children.toLocaleUpperCase(i18n.language)}
    </Text>
  );
}

/** Label on the start side, a control on the end side. */
export function SettingRow({
  label,
  detail,
  children,
}: {
  label: string;
  detail?: string;
  children?: ReactNode;
}) {
  return (
    <View style={styles.row}>
      <View style={styles.text}>
        {/* v1.3: labels never wrap; long translations shrink slightly. */}
        <Text
          style={styles.label}
          numberOfLines={children ? 1 : undefined}
          adjustsFontSizeToFit={Boolean(children)}
          minimumFontScale={0.8}
        >
          {label}
        </Text>
        {detail ? <Text style={styles.detail}>{detail}</Text> : null}
      </View>
      {children}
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
  const arrow = chevrons(useLayoutRtl()).forward;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={detail ? `${label}, ${detail}` : label}
      onPress={onPress}
      style={styles.row}
    >
      <View style={styles.text}>
        <Text style={styles.label}>{label}</Text>
        {detail ? <Text style={styles.detail}>{detail}</Text> : null}
      </View>
      <Text style={styles.arrow}>{arrow}</Text>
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
      onPress={onPress}
      style={styles.row}
    >
      <Text style={[styles.label, styles.text]}>{label}</Text>
      <Text style={styles.radio}>{selected ? '●' : '○'}</Text>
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
  label: { color: tokens.colors.text, fontSize: 15 },
  detail: { color: tokens.colors.muted, fontSize: tokens.typography.small },
  arrow: { color: tokens.colors.muted, fontSize: 22, paddingHorizontal: 8 },
  radio: { color: tokens.colors.primary, fontSize: 16, paddingHorizontal: 8 },
});
