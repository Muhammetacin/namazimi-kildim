import { StyleSheet, Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import { usePwa } from '../services/pwa';
import { tokens } from '../theme/tokens';
import { LinkRow, SectionHeading } from './SettingsParts';

/**
 * Web only (NK-062): install from Chromium's prompt, or the iOS steps.
 * Nothing in the native apps or an installed PWA.
 */
export function InstallApp() {
  const { t } = useTranslation();
  const { install } = usePwa();
  if (install.kind === 'none') return null;
  return (
    <>
      <SectionHeading>{t('pwa.section')}</SectionHeading>
      {install.kind === 'prompt' ? (
        <LinkRow
          label={t('pwa.install')}
          detail={t('pwa.installDetail')}
          onPress={() => void install.install()}
        />
      ) : (
        <Text style={styles.text}>{t('pwa.iosInstall')}</Text>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  text: { color: tokens.colors.text, fontSize: 14 },
});
