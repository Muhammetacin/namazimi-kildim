import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import { tokens } from '../theme/tokens';

/**
 * A red "!" next to the prayer title while a kerahat time lasts (owner
 * decision 2026-12-01, NK-079). One tap shows a tooltip that says so and
 * when it ends; another tap hides it.
 */
export function KerahatBadge({ endsAt }: { endsAt: string }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const message = t('kerahat.tooltip', { time: endsAt });
  return (
    <View style={styles.anchor}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${t('kerahat.label')}. ${message}`}
        accessibilityState={{ expanded: open }}
        aria-expanded={open}
        onPress={() => setOpen((value) => !value)}
        hitSlop={8}
        style={styles.badge}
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
      {open && (
        <View
          style={styles.tooltip}
          accessibilityLiveRegion="polite"
          accessibilityRole="alert"
        >
          <Text style={styles.tooltipTitle}>{t('kerahat.label')}</Text>
          <Text style={styles.tooltipText}>{message}</Text>
        </View>
      )}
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
    top: tokens.touchTarget - 4,
    end: 0,
    width: 220,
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
