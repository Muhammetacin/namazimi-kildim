import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { applyDeviceLocation } from '../../src/application/location';
import { BackHeader } from '../../src/components/BackHeader';
import { EmptyState } from '../../src/components/EmptyState';
import { Spacer } from '../../src/components/fit';
import { LANGUAGE_OPTIONS } from '../../src/components/languages';
import { Screen } from '../../src/components/Screen';
import {
  LinkRow,
  SectionHeading,
  SettingRow,
} from '../../src/components/SettingsParts';
import {
  asrSchoolLabel,
  methodLabel,
} from '../../src/components/setting-labels';
import { Toggle } from '../../src/components/Toggle';
import { useApp, type AppState } from '../../src/services/app-context';
import { appVersion } from '../../src/services/app-version';
import { cityCatalog, deviceLocation } from '../../src/services/cities';
import { tokens } from '../../src/theme/tokens';
import { useHeadingFont } from '../../src/services/fonts';

/**
 * Ayarlar (NK-048): a short menu of groups, each its own screen, so every
 * screen fits without scrolling (owner decision 2026-11-30).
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
  const heading = useHeadingFont();
  const { t } = useTranslation();
  const router = useRouter();
  const { settings } = app;
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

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

  const language =
    LANGUAGE_OPTIONS.find((option) => option.language === settings.language)
      ?.name ?? settings.language;

  return (
    <Screen>
      <BackHeader title={t('settings.title')} fallback="/" />
      {/* Groups with small icons, so the menu scans quickly (NK-094). */}
      <SectionHeading>{t('settings.groups.prayer')}</SectionHeading>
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
      <LinkRow
        icon="clock"
        label={t('settings.sections.times')}
        detail={`${methodLabel(t, settings.method)} · ${asrSchoolLabel(
          t,
          settings.asrSchool,
        )}`}
        onPress={() => router.push('/ayarlar/vakitler')}
      />
      <SectionHeading>{t('settings.groups.app')}</SectionHeading>
      <LinkRow
        icon="bell"
        label={t('settings.sections.notifications')}
        detail={t(
          settings.notifications.enabled ? 'settings.on' : 'settings.off',
        )}
        onPress={() => router.push('/ayarlar/bildirimler')}
      />
      <LinkRow
        icon="sliders"
        label={t('settings.sections.general')}
        detail={`${language} · ${t(`settings.formats.${settings.timeFormat}`)}`}
        onPress={() => router.push('/ayarlar/genel')}
      />
      <SectionHeading>{t('settings.groups.data')}</SectionHeading>
      <LinkRow
        icon="shield"
        label={t('settings.sections.data')}
        detail={t('settings.privacyPolicy')}
        onPress={() => router.push('/ayarlar/veri')}
      />
      <Spacer />
      <View style={styles.footer}>
        <Text style={[styles.brand, heading]}>{t('app.name')}</Text>
        <Text style={styles.muted}>
          {t('settings.version', { version: appVersion() })}
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  muted: { color: tokens.colors.muted, fontSize: 13 },
  text: { color: tokens.colors.text, fontSize: 14 },
  footer: { alignItems: 'center', gap: 2 },
  brand: {
    color: tokens.colors.primary,
    fontSize: 15,
    lineHeight: 19,
    fontWeight: '700',
  },
});
