import { useState } from 'react';
import { Platform, Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import { BackHeader } from '../../src/components/BackHeader';
import { EmptyState } from '../../src/components/EmptyState';
import { InstallApp } from '../../src/components/InstallApp';
import { LanguageFlag } from '../../src/components/LanguageFlag';
import { LANGUAGE_OPTIONS } from '../../src/components/languages';
import { Screen } from '../../src/components/Screen';
import { Select } from '../../src/components/Select';
import { SettingRow } from '../../src/components/SettingsParts';
import { THEMES, TIME_FORMATS, type Language } from '../../src/domain/settings';
import { isRtl } from '../../src/i18n';
import { useApp } from '../../src/services/app-context';
import { makeStyles } from '../../src/theme/theme';

/**
 * Ayarlar → Genel: language, 12/24 h, light/dark (NK-091) and installing
 * the web app (NK-048).
 * Changes are saved at once; "Tüm verileri sil" lives in Veri (NK-095).
 */
export default function SettingsGeneral() {
  const styles = useStyles();
  const app = useApp();
  const { t } = useTranslation();
  const [notice, setNotice] = useState<string | null>(null);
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
      <SettingRow label={t('settings.theme')} select>
        <Select
          label={t('settings.theme')}
          value={settings.theme}
          options={THEMES.map((theme) => ({
            value: theme,
            label: t(`settings.themes.${theme}`),
          }))}
          onChange={(theme) =>
            void app
              .updateSettings((current) => ({ ...current, theme }))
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
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  text: { color: c.text, fontSize: 14 },
}));
