import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Linking, Platform, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  createExport,
  exportFileName,
  importData,
  parseImport,
  serializeExport,
  type ParsedImport,
} from '../../src/application/data-transfer';
import { applyDeviceLocation } from '../../src/application/location';
import { BackHeader } from '../../src/components/BackHeader';
import { Button } from '../../src/components/Button';
import { EmptyState } from '../../src/components/EmptyState';
import { InstallApp } from '../../src/components/InstallApp';
import { LanguageFlag } from '../../src/components/LanguageFlag';
import { LANGUAGE_OPTIONS } from '../../src/components/languages';
import { ReminderStatus } from '../../src/components/ReminderStatus';
import { Screen } from '../../src/components/Screen';
import { Select } from '../../src/components/Select';
import {
  LinkRow,
  SectionHeading,
  SettingRow,
} from '../../src/components/SettingsParts';
import {
  asrSchoolLabel,
  methodLabel,
} from '../../src/components/setting-labels';
import { TextButton } from '../../src/components/TextButton';
import { Toggle } from '../../src/components/Toggle';
import {
  ASR_SCHOOLS,
  CALCULATION_METHODS,
  TIME_FORMATS,
  type Settings as AppSettings,
} from '../../src/domain/settings';
import { isRtl } from '../../src/i18n';
import { useApp, type AppState } from '../../src/services/app-context';
import { cityCatalog, deviceLocation } from '../../src/services/cities';
import { useClock } from '../../src/services/clock';
import { appVersion } from '../../src/services/app-version';
import { fileTransfer } from '../../src/services/file-transfer';
import { privacyPolicyUrl } from '../../src/services/links';
import { useReminders } from '../../src/services/reminders';
import { tokens } from '../../src/theme/tokens';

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
  return <SettingsBody app={app} />;
}

type Ready = Extract<AppState, { status: 'ready' }>;
type Notice = { text: string; alert?: boolean } | null;

function SettingsBody({ app }: { app: Ready }) {
  const { t } = useTranslation();
  const router = useRouter();
  const clock = useClock();
  const reminders = useReminders();
  const { settings } = app;
  const [notice, setNotice] = useState<Notice>(null);
  const [pending, setPending] = useState<Extract<
    ParsedImport,
    { ok: true }
  > | null>(null);
  const [busy, setBusy] = useState(false);

  const save = (change: (current: AppSettings) => AppSettings) =>
    app.updateSettings(change).catch(() => undefined);

  async function toggleAutoLocation(on: boolean) {
    setNotice(null);
    if (!on) return save((current) => ({ ...current, autoLocation: false }));
    setBusy(true);
    try {
      const result = await applyDeviceLocation({
        position: deviceLocation,
        catalog: cityCatalog,
        settings: app.services.settings,
      });
      await app.reloadSettings();
      if (result.status === 'denied')
        setNotice({
          text: t(
            result.canAskAgain ? 'location.denied' : 'location.deniedPermanent',
          ),
          alert: true,
        });
      else if (result.status !== 'updated')
        setNotice({ text: t(`location.${result.status}`), alert: true });
    } catch {
      setNotice({ text: t('location.failed'), alert: true });
    } finally {
      setBusy(false);
    }
  }

  async function exportAll() {
    setNotice(null);
    try {
      const file = await createExport({
        settings: app.services.settings,
        records: app.repository,
        now: clock,
      });
      await fileTransfer.share(
        exportFileName(app.schedule.today(clock())),
        serializeExport(file),
      );
    } catch {
      setNotice({ text: t('settings.exportFailed'), alert: true });
    }
  }

  async function pickImport() {
    setNotice(null);
    setPending(null);
    let text: string | null;
    try {
      text = await fileTransfer.pick();
    } catch {
      setNotice({ text: t('settings.importErrors.notJson'), alert: true });
      return;
    }
    if (text === null) return;
    const parsed = parseImport(text);
    if (!parsed.ok)
      setNotice({
        text: t(`settings.importErrors.${parsed.reason}`),
        alert: true,
      });
    else setPending(parsed);
  }

  async function confirmImport() {
    if (!pending) return;
    setBusy(true);
    try {
      const result = await importData(
        {
          records: app.repository,
          saveSettings: (next) => app.updateSettings(() => next),
        },
        pending,
        app.schedule.today(clock()),
      );
      await app.records.reloadAll();
      setNotice({ text: t('settings.imported', result) });
    } catch {
      await app.records.reloadAll().catch(() => undefined);
      setNotice({ text: t('settings.importErrors.failed'), alert: true });
    } finally {
      setPending(null);
      setBusy(false);
    }
  }

  const directionChanges = (language: AppSettings['language']) =>
    Platform.OS !== 'web' && isRtl(language) !== isRtl(settings.language);

  return (
    <Screen>
      <BackHeader title={t('settings.title')} fallback="/" />

      <SectionHeading>{t('settings.sections.location')}</SectionHeading>
      <LinkRow
        label={t('settings.location')}
        detail={settings.location.name}
        onPress={() => router.push('/ayarlar/konum')}
      />
      <SettingRow label={t('settings.autoLocation')}>
        <Toggle
          label={t('settings.autoLocation')}
          value={settings.autoLocation}
          disabled={busy}
          onChange={(on) => void toggleAutoLocation(on)}
        />
      </SettingRow>

      <SectionHeading>{t('settings.sections.times')}</SectionHeading>
      <SettingRow label={t('settings.method')} select>
        <Select
          label={t('settings.method')}
          value={settings.method}
          options={CALCULATION_METHODS.map((method) => ({
            value: method,
            label: methodLabel(t, method),
          }))}
          onChange={(method) => save((current) => ({ ...current, method }))}
        />
      </SettingRow>
      <SettingRow label={t('settings.asrLabel')} select>
        <Select
          label={t('settings.asrLabel')}
          value={settings.asrSchool}
          options={ASR_SCHOOLS.map((school) => ({
            value: school,
            label: asrSchoolLabel(t, school),
          }))}
          onChange={(asrSchool) =>
            save((current) => ({ ...current, asrSchool }))
          }
        />
      </SettingRow>

      <SectionHeading>{t('settings.sections.notifications')}</SectionHeading>
      <SettingRow label={t('settings.reminders')}>
        <Toggle
          label={t('settings.reminders')}
          value={settings.notifications.enabled}
          onChange={(enabled) => {
            void save((current) => ({
              ...current,
              notifications: { ...current.notifications, enabled },
            }));
            // Turning reminders on asks for the permission when still possible.
            if (enabled) void reminders.request();
          }}
        />
      </SettingRow>
      <ReminderStatus enabled={settings.notifications.enabled} />
      <LinkRow
        label={t('settings.notificationPrefs')}
        onPress={() => router.push('/ayarlar/bildirimler')}
      />

      <SectionHeading>{t('settings.sections.general')}</SectionHeading>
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
            void save((current) => ({ ...current, language })).then(() =>
              setNotice(
                restart ? { text: t('settings.restartForDirection') } : null,
              ),
            );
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
            save((current) => ({ ...current, timeFormat }))
          }
        />
      </SettingRow>

      <InstallApp />

      <SectionHeading>{t('settings.sections.data')}</SectionHeading>
      <Text style={styles.muted}>{t('settings.privacy')}</Text>
      <LinkRow
        label={t('settings.privacyPolicy')}
        onPress={() =>
          void Linking.openURL(privacyPolicyUrl(settings.language))
        }
      />
      <LinkRow
        label={t('settings.export')}
        detail={t('settings.exportDetail')}
        onPress={() => void exportAll()}
      />
      <LinkRow
        label={t('settings.import')}
        detail={t('settings.importDetail')}
        onPress={() => void pickImport()}
      />
      {pending && (
        <View style={styles.confirm}>
          <Text style={styles.text}>
            {t('settings.importConfirm', { count: pending.records.length })}
          </Text>
          <Button
            label={t('settings.importAction')}
            disabled={busy}
            onPress={() => void confirmImport()}
          />
          <TextButton
            label={t('common.cancel')}
            onPress={() => setPending(null)}
          />
        </View>
      )}
      {notice && (
        <Text
          accessibilityRole={notice.alert ? 'alert' : 'text'}
          accessibilityLiveRegion="polite"
          style={styles.text}
        >
          {notice.text}
        </Text>
      )}

      <View style={styles.footer}>
        <Text style={styles.brand}>{t('app.name')}</Text>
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
  confirm: {
    gap: tokens.spacing.sm,
    padding: tokens.spacing.md,
    borderRadius: tokens.radius.card,
    backgroundColor: tokens.colors.card,
    borderWidth: 1,
    borderColor: tokens.colors.border,
  },
  footer: { alignItems: 'center', gap: 2, marginTop: tokens.spacing.md },
  brand: { color: tokens.colors.primary, fontSize: 15, fontWeight: '700' },
});
