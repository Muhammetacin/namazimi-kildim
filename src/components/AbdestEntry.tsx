import { useState } from 'react';
import { Pressable } from 'react-native';
import { useTranslation } from 'react-i18next';
import { tokens } from '../theme/tokens';
import { makeStyles, useColors } from '../theme/theme';
import { AbdestModal } from './AbdestModal';
import { SvgIcon } from './SvgIcon';

/**
 * The small, unobtrusive entry to the abdest guide (owner decision
 * 2026-12-16, NK-080): a water-drop icon button in the top corner of Saat,
 * next to the settings icon. Kıldım stays the only primary button.
 */
export function AbdestEntry() {
  const styles = useStyles();
  const colors = useColors();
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
        {/* Same colour as the other bar icons (NK-107). */}
        <SvgIcon name="drop" size={24} color={colors.primary} />
      </Pressable>
      <AbdestModal visible={open} onClose={() => setOpen(false)} />
    </>
  );
}

const useStyles = makeStyles((c) => ({
  button: {
    minWidth: tokens.touchTarget,
    minHeight: tokens.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
