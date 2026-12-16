import type { ReactNode } from 'react';
import {
  Platform,
  Pressable,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { tokens } from '../theme/tokens';
import { makeStyles, useColors } from '../theme/theme';
import { Chevron } from './Chevron';
import { SvgIcon, type SvgIconName } from './SvgIcon';
import { useFit } from './fit';

/** Uppercase section heading ("KONUM") with even spacing (v1.3). */
export function SectionHeading({ children }: { children: string }) {
  const styles = useStyles();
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
  icon,
  children,
}: {
  label: string;
  detail?: string;
  select?: boolean;
  /** Small line icon at the start (Ayarlar menu, NK-094). */
  icon?: SvgIconName;
  children?: ReactNode;
}) {
  const styles = useStyles();
  const { width } = useWindowDimensions();
  const { compact } = useFit();
  const stacked = select && width < NARROW_WIDTH;
  return (
    <View
      style={[
        styles.row,
        stacked && styles.stacked,
        stacked && compact && styles.stackedCompact,
      ]}
    >
      {icon && !stacked ? <RowIcon name={icon} /> : null}
      <View style={stacked ? styles.stackedText : styles.text}>
        <Text style={styles.label} numberOfLines={children ? 2 : undefined}>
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

/**
 * Several short settings side by side, each a small label over its select,
 * so Ayarlar holds them all without sub-screens or scrolling (NK-106).
 */
export function SettingGrid({
  icon,
  items,
}: {
  icon?: SvgIconName;
  items: { label: string; control: ReactNode }[];
}) {
  const styles = useStyles();
  return (
    <View style={styles.row}>
      {icon ? <RowIcon name={icon} /> : null}
      <View style={styles.grid}>
        {items.map((item) => (
          <View key={item.label} style={styles.gridItem}>
            {/* The select carries the same label for screen readers. */}
            <Text
              style={styles.gridLabel}
              numberOfLines={1}
              importantForAccessibility="no"
              accessibilityElementsHidden
            >
              {item.label}
            </Text>
            {item.control}
          </View>
        ))}
      </View>
    </View>
  );
}

/** Whole-row link with "›" (Konum, Bildirim tercihleri). */
export function LinkRow({
  label,
  detail,
  icon,
  onPress,
}: {
  label: string;
  detail?: string;
  /** Small line icon at the start (Ayarlar menu, NK-094). */
  icon?: SvgIconName;
  onPress: () => void;
}) {
  const styles = useStyles();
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
      {icon ? <RowIcon name={icon} /> : null}
      <View style={styles.text}>
        <Text style={styles.label}>{label}</Text>
        {detail ? <Text style={styles.detail}>{detail}</Text> : null}
      </View>
      <Chevron />
    </Pressable>
  );
}

/** Icon in a tinted rounded square, so the menu scans quickly (NK-094). */
function RowIcon({ name }: { name: SvgIconName }) {
  const styles = useStyles();
  const colors = useColors();
  return (
    <View style={styles.icon}>
      <SvgIcon name={name} size={18} color={colors.primary} />
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  icon: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: c.selected,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heading: {
    marginTop: tokens.spacing.sm,
    color: c.muted,
    fontSize: 12,
    // Tight line: three headings on the menu still fit at 360 × 560.
    lineHeight: 14,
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
    borderBottomColor: c.rowBorder,
  },
  text: { flex: 1, gap: 2 },
  grid: { flex: 1, flexDirection: 'row', gap: 8 },
  gridItem: { flex: 1, minWidth: 0, gap: 2 },
  gridLabel: { color: c.muted, fontSize: tokens.typography.small },
  stacked: {
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 6,
    paddingVertical: 10,
  },
  // Short windows: tighter, so the screen fits without scrolling.
  stackedCompact: { gap: 2, paddingVertical: 4 },
  stackedText: { gap: 2 },
  stackedControl: { alignSelf: 'stretch' },
  label: { color: c.text, fontSize: 15 },
  detail: { color: c.muted, fontSize: tokens.typography.small },
}));
