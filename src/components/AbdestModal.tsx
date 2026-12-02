import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { tokens } from '../theme/tokens';
import { ABDEST_PANEL_ASPECT, ABDEST_STEPS, AbdestScene } from './AbdestScenes';
import { ArrowButton } from './ArrowButton';
import { Button } from './Button';
import { FitBox, useFit } from './fit';
import { SvgIcon } from './SvgIcon';

/**
 * "Abdest alıyorum" (owner decision 2026-12-01, NK-080–NK-083): a full-screen
 * window with the Rabbi yessir prayer as subtitle, the steps as comic panels
 * and "Abdestimi aldım" at the bottom. Closing it saves nothing.
 */
export function AbdestModal({
  visible,
  onClose,
  onDone,
}: {
  visible: boolean;
  onClose: () => void;
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const { compact, gap } = useFit();
  const [index, setIndex] = useState(0);
  // Every time it opens, start at the first step.
  useEffect(() => {
    if (visible) setIndex(0);
  }, [visible]);
  const step = ABDEST_STEPS[index];
  const last = ABDEST_STEPS.length - 1;
  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.safe}>
        <View style={[styles.body, { gap }]}>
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
            <Text style={styles.arabic} accessibilityLanguage="ar">
              {t('abdest.duaArabic')}
            </Text>
            <Text style={styles.reading}>{t('abdest.duaReading')}</Text>
            {!compact && (
              <Text style={styles.meaning}>{t('abdest.duaMeaning')}</Text>
            )}
          </View>
          {/* The panel takes all height left over (no scrolling). */}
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
          <Button tone="secondary" label={t('abdest.done')} onPress={onDone} />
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
  arabic: {
    color: tokens.colors.text,
    fontSize: 20,
    lineHeight: 32,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  reading: {
    color: tokens.colors.text,
    fontSize: 14,
    fontStyle: 'italic',
    textAlign: 'center',
  },
  meaning: { color: tokens.colors.muted, fontSize: 13, textAlign: 'center' },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    maxWidth: tokens.contentWidth,
    alignSelf: 'center',
  },
  stepText: { flex: 1, alignItems: 'center', gap: 2 },
  stepTitle: { color: tokens.colors.text, fontSize: 16, fontWeight: '700' },
  stepBody: {
    color: tokens.colors.text,
    fontSize: 14,
    lineHeight: 19,
    textAlign: 'center',
  },
});
