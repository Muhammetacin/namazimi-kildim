import { useEffect, useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { tokens } from '../theme/tokens';
import { makeStyles, useColors } from '../theme/theme';
import { Button } from './Button';
import { FitBox, useFit } from './fit';
import { ABDEST_PANEL_ASPECT, ABDEST_STEPS, AbdestScene } from './AbdestScenes';
import { ArrowButton } from './ArrowButton';
import { SvgIcon } from './SvgIcon';
import { useHeadingFont } from '../services/fonts';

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
  const styles = useStyles();
  const colors = useColors();
  const heading = useHeadingFont();
  const { t, i18n } = useTranslation();
  const { gap, compact } = useFit();
  const [index, setIndex] = useState(0);
  // Every time it opens, start at the first step.
  useEffect(() => {
    if (visible) setIndex(0);
  }, [visible]);
  const step = ABDEST_STEPS[index];
  const last = ABDEST_STEPS.length - 1;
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
              <SvgIcon name="close" size={26} color={colors.text} />
            </Pressable>
          </View>
          <View style={styles.centre}>
            <Text accessibilityRole="header" style={[styles.title, heading]}>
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
          {/* NK-083: one comic panel at a time; it takes all height left
              over, so the window never scrolls. */}
          <FitBox aspect={ABDEST_PANEL_ASPECT} minHeight={120}>
            {(width) => <AbdestScene step={step} width={width} />}
          </FitBox>
          <View style={styles.stepRow}>
            <ArrowButton
              direction="previous"
              label={t('abdest.previous')}
              disabled={index === 0}
              onPress={() => setIndex((i) => Math.max(0, i - 1))}
            />
            <View
              style={styles.stepText}
              accessible
              accessibilityLiveRegion="polite"
              aria-live="polite"
            >
              <Text style={styles.stepTitle}>
                {t('abdest.step', { n: index + 1, total: last + 1 })} ·{' '}
                {t(`abdest.steps.${step}.title`)}
              </Text>
              <Text style={styles.stepBody}>
                {t(`abdest.steps.${step}.text`)}
              </Text>
            </View>
            <ArrowButton
              direction="next"
              label={t('abdest.next')}
              disabled={index === last}
              onPress={() => setIndex((i) => Math.min(last, i + 1))}
            />
          </View>
          {/* NK-082: closes the window; nothing is recorded (owner decision
              2026-12-16: no abdest counter). */}
          <Button tone="water" label={t('abdest.done')} onPress={onClose} />
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const useStyles = makeStyles((c) => ({
  safe: { flex: 1, backgroundColor: c.background },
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
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
  },
  stepText: { flex: 1, alignItems: 'center', gap: 2 },
  stepTitle: { color: c.text, fontSize: 16, fontWeight: '700' },
  stepBody: {
    color: c.text,
    fontSize: 14,
    lineHeight: 19,
    textAlign: 'center',
  },
  title: {
    color: c.primary,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '700',
    textAlign: 'center',
  },
  arabic: {
    color: c.text,
    fontSize: 22,
    lineHeight: 36,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  arabicCompact: { fontSize: 18, lineHeight: 30 },
  reading: {
    color: c.text,
    fontSize: 14,
    fontStyle: 'italic',
    textAlign: 'center',
  },
  meaning: { color: c.muted, fontSize: 13, textAlign: 'center' },
}));
