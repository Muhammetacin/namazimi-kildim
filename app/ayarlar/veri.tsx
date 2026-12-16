import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Linking, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  createExport,
  exportFileName,
  importData,
  parseImport,
  serializeExport,
  type ParsedImport,
} from '../../src/application/data-transfer';
import { BackHeader } from '../../src/components/BackHeader';
import { Button } from '../../src/components/Button';
import { EmptyState } from '../../src/components/EmptyState';
import { Spacer } from '../../src/components/fit';
import { InstallApp } from '../../src/components/InstallApp';
import { ResetData } from '../../src/components/ResetData';
import { Screen } from '../../src/components/Screen';
import { LinkRow } from '../../src/components/SettingsParts';
import { TextButton } from '../../src/components/TextButton';
import { useApp, type AppState } from '../../src/services/app-context';
import { useClock } from '../../src/services/clock';
import { fileTransfer } from '../../src/services/file-transfer';
import { privacyPolicyUrl } from '../../src/services/links';
import { tokens } from '../../src/theme/tokens';
import { makeStyles } from '../../src/theme/theme';

/**
 * Ayarlar → Veri ve gizlilik: privacy, export and import (NK-051, NK-068)
 * and "Tüm verileri sil" at the bottom (NK-095).
 */
export default function SettingsData() {
  const app = useApp();
  const { t } = useTranslation();
  if (app.status !== 'ready') {
    return (
      <Screen>
        <BackHeader title={t('settings.sections.data')} fallback="/ayarlar" />
        <EmptyState title={t('common.loading')} />
      </Screen>
    );
  }
  return <DataBody app={app} />;
}

type Ready = Extract<AppState, { status: 'ready' }>;
type Notice = { text: string; alert?: boolean } | null;

function DataBody({ app }: { app: Ready }) {
  const styles = useStyles();
  const { t } = useTranslation();
  const router = useRouter();
  const clock = useClock();
  const [notice, setNotice] = useState<Notice>(null);
  const [pending, setPending] = useState<Extract<
    ParsedImport,
    { ok: true }
  > | null>(null);
  const [busy, setBusy] = useState(false);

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

  return (
    <Screen>
      <BackHeader title={t('settings.sections.data')} fallback="/ayarlar" />
      <Text style={styles.muted}>{t('settings.privacy')}</Text>
      <LinkRow
        label={t('settings.privacyPolicy')}
        onPress={() =>
          void Linking.openURL(privacyPolicyUrl(app.settings.language))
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
      {/* Web only: install the app (moved here from Genel, NK-106). */}
      <InstallApp />
      <Spacer />
      {/* At the bottom, away from other actions; 5-second confirmation,
          then onboarding (NK-095). */}
      {!pending && (
        <ResetData
          onReset={async () => {
            await app.resetAll();
            router.replace('/onboarding');
          }}
        />
      )}
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  muted: { color: c.muted, fontSize: 13 },
  text: { color: c.text, fontSize: 14 },
  confirm: {
    gap: tokens.spacing.sm,
    padding: tokens.spacing.md,
    borderRadius: tokens.radius.card,
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
  },
}));
