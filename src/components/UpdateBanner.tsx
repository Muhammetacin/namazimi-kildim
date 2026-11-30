import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { usePwa } from '../services/pwa';
import { tokens } from '../theme/tokens';

/**
 * Web only (NK-060): a new version is installed by the service worker; the
 * user decides when to reload, so nothing is lost while tapping.
 */
export function UpdateBanner() {
  const { t } = useTranslation();
  const { updateReady, applyUpdate } = usePwa();
  if (!updateReady) return null;
  return (
    <View style={styles.wrap} accessibilityRole="alert">
      <Text style={styles.text}>{t('pwa.updateReady')}</Text>
      <Pressable
        accessibilityRole="button"
        onPress={applyUpdate}
        style={styles.button}
      >
        <Text style={styles.action}>{t('pwa.updateAction')}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: tokens.spacing.md,
    right: tokens.spacing.md,
    bottom: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.spacing.sm,
    paddingStart: tokens.spacing.md,
    borderRadius: tokens.radius.card,
    backgroundColor: tokens.colors.text,
  },
  text: { flex: 1, color: tokens.colors.white, fontSize: 14 },
  button: {
    minHeight: tokens.touchTarget,
    paddingHorizontal: tokens.spacing.md,
    justifyContent: 'center',
  },
  action: { color: tokens.colors.progress, fontSize: 15, fontWeight: '700' },
});
