import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Platform, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { applyDeviceLocation } from '../../src/application/location';
import { BackHeader } from '../../src/components/BackHeader';
import { EmptyState } from '../../src/components/EmptyState';
import { Spacer, useFit } from '../../src/components/fit';
import { LANGUAGE_OPTIONS } from '../../src/components/languages';
import { Screen } from '../../src/components/Screen';
import {
  LinkRow,
  SectionHeading,
  SettingGrid,
  SettingRow,
} from '../../src/components/SettingsParts';
import {
  asrSchoolLabel,
  methodLabel,
} from '../../src/components/setting-labels';
import { Select } from '../../src/components/Select';
import { LanguageFlag } from '../../src/components/LanguageFlag';
import { Toggle } from '../../src/components/Toggle';
import {
  ASR_SCHOOLS,
  CALCULATION_METHODS,
  THEMES,
  TIME_FORMATS,
  type Language,
} from '../../src/domain/settings';
import { isRtl } from '../../src/i18n';
import { useApp, type AppState } from '../../src/services/app-context';
import { appVersion } from '../../src/services/app-version';
import { cityCatalog, deviceLocation } from '../../src/services/cities';
import { makeStyles } from '../../src/theme/theme';
import { useHeadingFont } from '../../src/services/fonts';

/**
 * Ayarlar (NK-048): one screen in three groups; method, Asr, language, 12/24 h
 * and appearance are chosen right here (NK-106), Konum, Bildirimler and Veri
 * have their own screens. Fits without scrolling (owner decision 2026-11-30).
 */
export default function SettingsScreen() {
  const app = useApp();
  const { t } = useTranslation();
  if (app.status !== 'ready') {
    return (
      <Screen>
        <BackHeader title={t('settings.title')} fallback="/" />
        <EmptyState title={t('common.loading')} />
      </Screen>
    );
  }
  return <SettingsMenu app={app} />;
}

type Ready = Extract<AppState, { status: 'ready' }>;

function SettingsMenu({ app }: { app: Ready }) {
  const styles = useStyles();
  const heading = useHeadingFont();
  const { t } = useTranslation();
  const router = useRouter();
  const { settings } = app;
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { compact } = useFit();

  async function toggleAutoLocation(on: boolean) {
    setNotice(null);
    if (!on) {
      await app
        .updateSettings((current) => ({ ...current, autoLocation: false }))
        .catch(() => undefined);
      return;
    }
    setBusy(true);
    try {
      const result = await applyDeviceLocation({
        position: deviceLocation,
        catalog: cityCatalog,
        settings: app.services.settings,
      });
      await app.reloadSettings();
      if (result.status === 'denied')
        setNotice(
          t(
            result.canAskAgain ? 'location.denied' : 'location.deniedPermanent',
          ),
        );
      else if (result.status !== 'updated')
        setNotice(t(`location.${result.status}`));
    } catch {
      setNotice(t('location.failed'));
    } finally {
      setBusy(false);
    }
  }

  const save = (change: Partial<typeof settings>) =>
    app
      .updateSettings((current) => ({ ...current, ...change }))
      .catch(() => undefined);
  // Native apps change the layout direction only after a restart.
  const directionChanges = (language: Language) =>
    Platform.OS !== 'web' && isRtl(language) !== isRtl(settings.language);

  return (
    <Screen>
      <BackHeader title={t('settings.title')} fallback="/" />
      {/* Groups with small icons, so the menu scans quickly (NK-094); short
          windows drop the group headings so everything fits (NK-106). */}
      {!compact && (
        <SectionHeading>{t('settings.groups.prayer')}</SectionHeading>
      )}
      <LinkRow
        icon="pin"
        label={t('settings.sections.location')}
        detail={settings.location.name}
        onPress={() => router.push('/ayarlar/konum')}
      />
      <SettingRow icon="locate" label={t('settings.autoLocation')}>
        <Toggle
          label={t('settings.autoLocation')}
          value={settings.autoLocation}
          disabled={busy}
          onChange={(on) => void toggleAutoLocation(on)}
        />
      </SettingRow>
      {notice && (
        <Text accessibilityRole="alert" style={styles.text}>
          {notice}
        </Text>
      )}
      {/* The short settings are chosen right here, no sub-screen (NK-106). */}
      <SettingGrid
        icon="clock"
        items={[
          {
            label: t('settings.method'),
            control: (
              <Select
                fill
                label={t('settings.method')}
                value={settings.method}
                options={CALCULATION_METHODS.map((method) => ({
                  value: method,
                  label: methodLabel(t, method),
                }))}
                onChange={(method) => void save({ method })}
              />
            ),
          },
          {
            label: t('settings.asrLabel'),
            control: (
              <Select
                fill
                label={t('settings.asrLabel')}
                value={settings.asrSchool}
                options={ASR_SCHOOLS.map((school) => ({
                  value: school,
                  label: asrSchoolLabel(t, school),
                }))}
                onChange={(asrSchool) => void save({ asrSchool })}
              />
            ),
          },
        ]}
      />
      {!compact && <SectionHeading>{t('settings.groups.app')}</SectionHeading>}
      <LinkRow
        icon="bell"
        label={t('settings.sections.notifications')}
        detail={t(
          settings.notifications.enabled ? 'settings.on' : 'settings.off',
        )}
        onPress={() => router.push('/ayarlar/bildirimler')}
      />
      <SettingGrid
        icon="sliders"
        items={[
          {
            label: t('settings.language'),
            control: (
              <Select
                fill
                label={t('settings.language')}
                value={settings.language}
                options={LANGUAGE_OPTIONS.map((option) => ({
                  value: option.language,
                  label: option.name,
                  icon: (
                    <LanguageFlag
                      countryCode={option.flag}
                      label=""
                      size={18}
                    />
                  ),
                }))}
                onChange={(language) => {
                  const restart = directionChanges(language);
                  void save({ language }).then(() =>
                    setNotice(
                      restart ? t('settings.restartForDirection') : null,
                    ),
                  );
                }}
              />
            ),
          },
          {
            label: t('settings.timeFormat'),
            control: (
              <Select
                fill
                label={t('settings.timeFormat')}
                value={settings.timeFormat}
                options={TIME_FORMATS.map((format) => ({
                  value: format,
                  label: t(`settings.formats.${format}`),
                }))}
                onChange={(timeFormat) => void save({ timeFormat })}
              />
            ),
          },
          {
            label: t('settings.theme'),
            control: (
              <Select
                fill
                label={t('settings.theme')}
                value={settings.theme}
                options={THEMES.map((theme) => ({
                  value: theme,
                  label: t(`settings.themes.${theme}`),
                }))}
                onChange={(theme) => void save({ theme })}
              />
            ),
          },
        ]}
      />
      {!compact && <SectionHeading>{t('settings.groups.data')}</SectionHeading>}
      <LinkRow
        icon="shield"
        label={t('settings.sections.data')}
        detail={t('settings.privacyPolicy')}
        onPress={() => router.push('/ayarlar/veri')}
      />
      <Spacer />
      {/* Short windows: the version line only, so the menu fits. */}
      <View style={styles.footer}>
        {!compact && (
          <Text style={[styles.brand, heading]}>{t('app.name')}</Text>
        )}
        <Text style={styles.muted}>
          {t('settings.version', { version: appVersion() })}
        </Text>
      </View>
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  muted: { color: c.muted, fontSize: 13 },
  text: { color: c.text, fontSize: 14 },
  footer: { alignItems: 'center', gap: 2 },
  brand: {
    color: c.primary,
    fontSize: 15,
    lineHeight: 19,
    fontWeight: '700',
  },
}));
