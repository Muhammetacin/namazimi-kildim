import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { tokens } from '../theme/tokens';
import { useFit } from './fit';
import { SvgIcon } from './SvgIcon';

/**
 * "Abdest alıyorum" (owner decisions 2026-12-01 and 2026-12-16, NK-080): a
 * full-screen window opened from the small drop icon on Saat. Top: title
 * with the Rabbi yessir prayer (NK-081); middle: the steps (NK-083);
 * bottom: "Abdestimi aldım" (NK-082). Closing it saves nothing.
 */
export function AbdestModal({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const { gap } = useFit();
  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.safe}>
        <View style={[styles.body, { gap }]} testID="abdest-modal">
          <View style={styles.top}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('abdest.close')}
              onPress={onClose}
              style={styles.close}
            >
              <SvgIcon name="close" size={26} color={tokens.colors.text} />
            </Pressable>
          </View>
          <View style={styles.centre}>
            <Text accessibilityRole="header" style={styles.title}>
              {t('abdest.title')}
            </Text>
          </View>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: tokens.colors.background },
  body: {
    flex: 1,
    width: '100%',
    maxWidth: tokens.contentWidth,
    alignSelf: 'center',
    padding: tokens.spacing.md,
  },
  top: { flexDirection: 'row', justifyContent: 'flex-end' },
  close: {
    minWidth: tokens.touchTarget,
    minHeight: tokens.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centre: { alignItems: 'center', gap: 4 },
  title: {
    color: tokens.colors.primary,
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
  },
});
