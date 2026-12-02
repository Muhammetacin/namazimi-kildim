import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { LocalDate } from '../domain/local-date';
import { AbdestModal } from './AbdestModal';
import { Button } from './Button';

/** Seconds the button shows "✓ Abdest aldım" after saving (owner, 2026-12-02). */
export const ABDEST_TAKEN_SECONDS = 60;

/**
 * Light emerald "Abdest al" above Kıldım (owner decisions 2026-12-01/02).
 * It opens the abdest window; "Abdestimi aldım" there adds one to today's
 * count, and for a minute the button itself reads "✓ Abdest aldım".
 * Tapping it then opens the window again, for a next abdest.
 */
type Props = {
  today: LocalDate;
  onAdd(date: LocalDate, delta: number): Promise<void>;
};

export function AbdestAction({ today, onAdd }: Props) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [taken, setTaken] = useState(false);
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
    setTaken(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(
      () => setTaken(false),
      ABDEST_TAKEN_SECONDS * 1000,
    );
  }

  return (
    <>
      <Button
        tone="secondary"
        label={taken ? t('abdest.taken') : t('abdest.take')}
        onPress={() => setOpen(true)}
      />
      <AbdestModal
        visible={open}
        onClose={() => setOpen(false)}
        onDone={done}
      />
    </>
  );
}
