import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { tokens } from '../theme/tokens';
import { Button } from './Button';
import { useFit } from './fit';
import { SvgIcon } from './SvgIcon';

/**
 * "Abdest alıyorum" (owner decisions 2026-12-01 and 2026-12-16, NK-080): a
 * full-screen window opened from the small drop icon on Saat. Top: title
 * with the Rabbi yessir prayer (NK-081); middle: the steps (NK-083);
 * bottom: "Abdestimi aldım" (NK-082). Closing it saves nothing.
 */
/**
 * Rabbi yessir (NK-081), from Diyanet's "Peygamberimizin Dilinden Dualar";
 * see docs/abdest.md. It is the prayer itself, so it is not translated: the
 * reading and meaning come from the translations.
 */
export const RABBI_YESSIR = 'رَبِّ يَسِّرْ وَلَا تُعَسِّرْ، رَبِّ تَمِّمْ بِالْخَيْرِ';

export function AbdestModal({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const { t, i18n } = useTranslation();
  const { gap, compact } = useFit();
  // In Arabic the prayer is its own meaning: no Latin reading or gloss.
  const arabicUi = i18n.language === 'ar';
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
            {/* Subtitle: Rabbi yessir as real text, read as Arabic. */}
            <Text
              style={[styles.arabic, compact && styles.arabicCompact]}
              accessibilityLanguage="ar"
              // react-native-web: `lang` on the element for screen readers.
              {...({ lang: 'ar' } as object)}
              testID="abdest-dua"
            >
              {RABBI_YESSIR}
            </Text>
            {!arabicUi && (
              <Text style={styles.reading}>{t('abdest.duaReading')}</Text>
            )}
            {!arabicUi && !compact && (
              <Text style={styles.meaning}>{t('abdest.duaMeaning')}</Text>
            )}
          </View>
          {/* Room for the step panels (NK-083). */}
          <View style={styles.steps} />
          {/* NK-082: closes the window; nothing is recorded (owner decision
              2026-12-16: no abdest counter). */}
          <Button tone="water" label={t('abdest.done')} onPress={onClose} />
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
  steps: { flex: 1 },
  title: {
    color: tokens.colors.primary,
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
  },
  arabic: {
    color: tokens.colors.text,
    fontSize: 22,
    lineHeight: 36,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  arabicCompact: { fontSize: 18, lineHeight: 30 },
  reading: {
    color: tokens.colors.text,
    fontSize: 14,
    fontStyle: 'italic',
    textAlign: 'center',
  },
  meaning: { color: tokens.colors.muted, fontSize: 13, textAlign: 'center' },
});
