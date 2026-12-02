import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { LocalDate } from '../domain/local-date';
import { tokens } from '../theme/tokens';
import { AbdestModal } from './AbdestModal';
import { Button } from './Button';
import { TextButton } from './TextButton';

/** Seconds the "saved · Geri al" line stays before the button returns. */
export const ABDEST_UNDO_SECONDS = 6;

/**
 * Light emerald "Abdest al" above Kıldım (owner decision 2026-12-01). It opens
 * the abdest window; "Abdestimi aldım" there adds one to today's count, and
 * for a few seconds the button's place shows the count with "Geri al".
 */
type Props = {
  today: LocalDate;
  count: number;
  onAdd(date: LocalDate, delta: number): Promise<void>;
};

export function AbdestAction({ today, count, onAdd }: Props) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState<LocalDate | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  const ignore = () => undefined;

  function done() {
    setOpen(false);
    onAdd(today, 1).catch(ignore);
    setSaved(today);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(
      () => setSaved(null),
      ABDEST_UNDO_SECONDS * 1000,
    );
  }

  return (
    <>
      {saved ? (
        <View style={styles.saved} accessibilityLiveRegion="polite">
          <Text style={styles.savedText}>{t('abdest.saved', { count })}</Text>
          <TextButton
            label={t('abdest.undo')}
            onPress={() => {
              onAdd(saved, -1).catch(ignore);
              setSaved(null);
            }}
          />
        </View>
      ) : (
        <Button
          tone="secondary"
          label={t('abdest.take')}
          onPress={() => setOpen(true)}
        />
      )}
      <AbdestModal
        visible={open}
        onClose={() => setOpen(false)}
        onDone={done}
      />
    </>
  );
}

const styles = StyleSheet.create({
  saved: {
    minHeight: tokens.touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingStart: tokens.spacing.md,
    borderRadius: tokens.radius.small,
    borderWidth: 1.5,
    borderColor: tokens.colors.emerald,
  },
  savedText: { color: tokens.colors.emerald, fontSize: 15, fontWeight: '600' },
});
