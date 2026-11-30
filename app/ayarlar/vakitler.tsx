import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { BackHeader } from '../../src/components/BackHeader';
import { Button } from '../../src/components/Button';
import { EmptyState } from '../../src/components/EmptyState';
import { Spacer } from '../../src/components/fit';
import { Screen } from '../../src/components/Screen';
import { Select } from '../../src/components/Select';
import { SettingRow } from '../../src/components/SettingsParts';
import {
  asrSchoolLabel,
  methodLabel,
} from '../../src/components/setting-labels';
import { ASR_SCHOOLS, CALCULATION_METHODS } from '../../src/domain/settings';
import { useApp } from '../../src/services/app-context';

/** Ayarlar → Namaz vakitleri: calculation method and Asr (NK-048). */
export default function SettingsTimes() {
  const app = useApp();
  const router = useRouter();
  const { t } = useTranslation();
  const back = () =>
    router.canGoBack() ? router.back() : router.replace('/ayarlar');
  if (app.status !== 'ready') {
    return (
      <Screen>
        <BackHeader title={t('settings.sections.times')} fallback="/ayarlar" />
        <EmptyState title={t('common.loading')} />
      </Screen>
    );
  }
  const { settings } = app;
  const save = (change: Partial<typeof settings>) =>
    app
      .updateSettings((current) => ({ ...current, ...change }))
      .catch(() => undefined);
  return (
    <Screen>
      <BackHeader title={t('settings.sections.times')} fallback="/ayarlar" />
      <SettingRow label={t('settings.method')} select>
        <Select
          label={t('settings.method')}
          value={settings.method}
          options={CALCULATION_METHODS.map((method) => ({
            value: method,
            label: methodLabel(t, method),
          }))}
          onChange={(method) => void save({ method })}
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
          onChange={(asrSchool) => void save({ asrSchool })}
        />
      </SettingRow>
      <Spacer />
      <Button label={t('location.done')} onPress={back} />
    </Screen>
  );
}
