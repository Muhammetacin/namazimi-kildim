import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { tokens } from '../theme/tokens';
import { AbdestModal } from './AbdestModal';
import { SvgIcon } from './SvgIcon';

/**
 * The small, unobtrusive entry to the abdest guide (owner decision
 * 2026-12-16, NK-080): a water-drop icon button in the top corner of Saat,
 * next to the settings icon. Kıldım stays the only primary button.
 */
export function AbdestEntry() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('abdest.open')}
        onPress={() => setOpen(true)}
        style={styles.button}
        hitSlop={4}
        testID="abdest-open"
      >
        <SvgIcon name="drop" size={24} color={tokens.colors.water} />
      </Pressable>
      <AbdestModal visible={open} onClose={() => setOpen(false)} />
    </>
  );
}

const styles = StyleSheet.create({
  button: {
    minWidth: tokens.touchTarget,
    minHeight: tokens.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
