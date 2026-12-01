import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { tokens } from '../theme/tokens';
import { Button } from './Button';
import { TextButton } from './TextButton';

/** Seconds before "Sil" can be pressed (owner decision 2026-11-30). */
export const RESET_DELAY_SECONDS = 5;

type ResetProps = { onReset(): Promise<void> };

/**
 * "Tüm verileri sil": a red text button that opens a confirmation. The
 * delete button only works after a countdown, so a stray tap never deletes
 * anything.
 */
export function ResetData({ onReset }: ResetProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [seconds, setSeconds] = useState(RESET_DELAY_SECONDS);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  // A fresh countdown every time the dialog opens.
  useEffect(() => {
    if (!open) return;
    setSeconds(RESET_DELAY_SECONDS);
    const timer = setInterval(
      () => setSeconds((left) => Math.max(0, left - 1)),
      1000,
    );
    return () => clearInterval(timer);
  }, [open]);

  const close = () => {
    if (!busy) setOpen(false);
  };

  async function confirm() {
    setBusy(true);
    setFailed(false);
    try {
      await onReset();
      setOpen(false);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          setFailed(false);
          setOpen(true);
        }}
        style={styles.action}
      >
        <Text style={styles.actionLabel}>{t('reset.action')}</Text>
      </Pressable>
      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={close}
      >
        <View style={styles.backdrop}>
          <View style={styles.sheet} accessibilityViewIsModal>
            <Text accessibilityRole="header" style={styles.title}>
              {t('reset.title')}
            </Text>
            <Text style={styles.body}>{t('reset.body')}</Text>
            {failed && (
              <Text accessibilityRole="alert" style={styles.failed}>
                {t('reset.failed')}
              </Text>
            )}
            <Button
              tone="danger"
              label={
                seconds > 0 ? t('reset.wait', { seconds }) : t('reset.confirm')
              }
              disabled={seconds > 0 || busy}
              onPress={() => void confirm()}
            />
            <TextButton label={t('common.cancel')} onPress={close} />
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  // Red outline button (owner decision 2026-12-01).
  action: {
    minHeight: tokens.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: tokens.spacing.md,
    borderRadius: tokens.radius.small,
    borderWidth: 1.5,
    borderColor: tokens.colors.danger,
  },
  actionLabel: {
    color: tokens.colors.danger,
    fontSize: 16,
    fontWeight: '600',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(64,54,43,0.35)',
    justifyContent: 'center',
    padding: tokens.spacing.lg,
  },
  sheet: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 420,
    backgroundColor: tokens.colors.background,
    borderRadius: tokens.radius.card,
    padding: tokens.spacing.md,
    gap: tokens.spacing.sm,
  },
  title: { color: tokens.colors.text, fontSize: 17, fontWeight: '700' },
  body: { color: tokens.colors.text, fontSize: 14, lineHeight: 20 },
  failed: { color: tokens.colors.danger, fontSize: 14 },
});
