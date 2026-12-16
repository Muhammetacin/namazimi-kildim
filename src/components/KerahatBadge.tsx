import { useEffect } from 'react';
import {
  AccessibilityInfo,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import { tokens } from '../theme/tokens';

type Window = {
  /** Formatted end time of the kerahat window. */
  endsAt: string;
  /** Whole minutes left, rounded up; updates every minute. */
  minutesLeft: number;
};
type Props = { endsAt: string; open: boolean; onToggle: () => void };

/**
 * A red "!" in a circle to the right of the prayer title while a kerahat
 * time lasts (owner decision 2026-12-01, NK-079). One tap opens a tooltip
 * that says so, when it ends and how long is left; another tap closes it.
 * Screen readers hear it once when it appears. The tooltip is a separate
 * piece so the screen can lay it across the full title width, the same in
 * both reading directions.
 */
export function KerahatBadge({ endsAt, open, onToggle }: Props) {
  const { t } = useTranslation();
  const message = t('kerahat.tooltip', { time: endsAt });
  const label = `${t('kerahat.label')}. ${message}`;

  // Announce once per window: the badge mounts when a window starts.
  useEffect(() => {
    AccessibilityInfo.announceForAccessibility?.(label);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <View style={styles.anchor}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ expanded: open }}
        aria-expanded={open}
        onPress={onToggle}
        hitSlop={8}
        style={styles.badge}
        testID="kerahat-badge"
      >
        <Svg width={30} height={30} viewBox="0 0 24 24" aria-hidden>
          <Circle
            cx={12}
            cy={12}
            r={10}
            fill="none"
            stroke={tokens.colors.danger}
            strokeWidth={1.6}
          />
          <Path
            d="M12 7v6"
            stroke={tokens.colors.danger}
            strokeWidth={2.2}
            strokeLinecap="round"
          />
          <Circle cx={12} cy={16.6} r={1.25} fill={tokens.colors.danger} />
        </Svg>
      </Pressable>
    </View>
  );
}

/** What the "!" opens: kerahat, how long is left and when it ends. */
export function KerahatTooltip({ endsAt, minutesLeft }: Window) {
  const { t } = useTranslation();
  return (
    <View style={styles.tooltip} testID="kerahat-tooltip">
      <Text style={styles.tooltipTitle}>
        {`${t('kerahat.label')} · ${t('kerahat.remaining', { minutes: minutesLeft })}`}
      </Text>
      <Text style={styles.tooltipText}>
        {t('kerahat.tooltip', { time: endsAt })}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  anchor: { zIndex: 10 },
  badge: {
    minWidth: tokens.touchTarget,
    minHeight: tokens.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tooltip: {
    position: 'absolute',
    top: '100%',
    marginTop: 4,
    left: 0,
    right: 0,
    padding: tokens.spacing.sm,
    gap: 2,
    borderRadius: tokens.radius.card,
    backgroundColor: tokens.colors.card,
    borderWidth: 1,
    borderColor: tokens.colors.danger,
  },
  tooltipTitle: {
    color: tokens.colors.danger,
    fontSize: 14,
    fontWeight: '700',
  },
  tooltipText: { color: tokens.colors.text, fontSize: 13, lineHeight: 18 },
});
