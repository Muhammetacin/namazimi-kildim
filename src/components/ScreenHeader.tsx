import type { ReactNode } from 'react';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { tokens } from '../theme/tokens';
import { Icon } from './Icon';
import { SvgIcon } from './SvgIcon';

type Props = {
  /** Muted location line (Saat, Vakitler). */
  location?: string;
  /** Show the pin before the location (Saat). */
  pin?: boolean;
  /** Screen title in the bar (Takip). */
  title?: string;
  /** A small extra icon button before the settings icon (Saat: abdest). */
  action?: ReactNode;
};

/**
 * Top bar of the three main screens with the v1.3 settings icon (two
 * sliders). Shared by Saat, Vakitler and Takip.
 */
export function ScreenHeader({ location, pin = false, title, action }: Props) {
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <View style={styles.row}>
      <View style={styles.start}>
        {title ? (
          <Text accessibilityRole="header" style={styles.title}>
            {title}
          </Text>
        ) : (
          <View style={styles.location}>
            {pin && <SvgIcon name="pin" size={15} />}
            <Text style={styles.muted} numberOfLines={1}>
              {location}
            </Text>
          </View>
        )}
      </View>
      {action}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('common.openSettings')}
        onPress={() => router.push('/ayarlar')}
        style={styles.settings}
        hitSlop={4}
      >
        <Icon name="settings" />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  start: { flex: 1 },
  location: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  muted: { color: tokens.colors.muted, fontSize: tokens.typography.small },
  title: { color: tokens.colors.text, fontSize: 25, fontWeight: '600' },
  settings: {
    minWidth: tokens.touchTarget,
    minHeight: tokens.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
