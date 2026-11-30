import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Platform, StyleSheet, Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import { BackHeader } from '../../src/components/BackHeader';
import { Button } from '../../src/components/Button';
import { EmptyState } from '../../src/components/EmptyState';
import { Spacer } from '../../src/components/fit';
import { InstallApp } from '../../src/components/InstallApp';
import { LanguageFlag } from '../../src/components/LanguageFlag';
import { LANGUAGE_OPTIONS } from '../../src/components/languages';
import { ResetData } from '../../src/components/ResetData';
import { Screen } from '../../src/components/Screen';
import { Select } from '../../src/components/Select';
import { SettingRow } from '../../src/components/SettingsParts';
import { TIME_FORMATS, type Language } from '../../src/domain/settings';
import { isRtl } from '../../src/i18n';
import { useApp } from '../../src/services/app-context';
import { tokens } from '../../src/theme/tokens';

/**
 * Ayarlar → Genel: language, 12/24 h, installing the web app (NK-048) and
 * "Tüm verileri sil" (2026-11-30).
 */
export default function SettingsGeneral() {
  const app = useApp();
  const router = useRouter();
  const { t } = useTranslation();
  const [notice, setNotice] = useState<string | null>(null);
  const back = () =>
    router.canGoBack() ? router.back() : router.replace('/ayarlar');
  if (app.status !== 'ready') {
    return (
      <Screen>
        <BackHeader
          title={t('settings.sections.general')}
          fallback="/ayarlar"
        />
        <EmptyState title={t('common.loading')} />
      </Screen>
    );
  }
  const { settings } = app;
  // Native apps change the layout direction only after a restart.
  const directionChanges = (language: Language) =>
    Platform.OS !== 'web' && isRtl(language) !== isRtl(settings.language);
  return (
    <Screen>
      <BackHeader title={t('settings.sections.general')} fallback="/ayarlar" />
      <SettingRow label={t('settings.language')} select>
        <Select
          label={t('settings.language')}
          value={settings.language}
          options={LANGUAGE_OPTIONS.map((option) => ({
            value: option.language,
            label: option.name,
            icon: <LanguageFlag countryCode={option.flag} label="" size={18} />,
          }))}
          onChange={(language) => {
            const restart = directionChanges(language);
            void app
              .updateSettings((current) => ({ ...current, language }))
              .then(() =>
                setNotice(restart ? t('settings.restartForDirection') : null),
              )
              .catch(() => undefined);
          }}
        />
      </SettingRow>
      <SettingRow label={t('settings.timeFormat')} select>
        <Select
          label={t('settings.timeFormat')}
          value={settings.timeFormat}
          options={TIME_FORMATS.map((format) => ({
            value: format,
            label: t(`settings.formats.${format}`),
          }))}
          onChange={(timeFormat) =>
            void app
              .updateSettings((current) => ({ ...current, timeFormat }))
              .catch(() => undefined)
          }
        />
      </SettingRow>
      {notice && (
        <Text accessibilityLiveRegion="polite" style={styles.text}>
          {notice}
        </Text>
      )}
      <InstallApp />
      <Spacer />
      {/* Deletes everything after a 5-second confirmation, then onboarding. */}
      <ResetData
        onReset={async () => {
          await app.resetAll();
          router.replace('/onboarding');
        }}
      />
      <Button label={t('location.done')} onPress={back} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  text: { color: tokens.colors.text, fontSize: 14 },
});
