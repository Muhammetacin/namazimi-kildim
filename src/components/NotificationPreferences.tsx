import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { PRAYERS } from '../domain/prayer';
import {
  NOTIFICATION_LEAD_MINUTES,
  NOTIFICATION_SOUNDS,
  type NotificationSettings,
} from '../domain/settings';
import type { AppState } from '../services/app-context';
import { tokens } from '../theme/tokens';
import { BackHeader } from './BackHeader';
import { Button } from './Button';
import { OnboardingSteps } from './OnboardingSteps';
import { Select } from './Select';
import { ReminderStatus } from './ReminderStatus';
import { RadioRow, SectionHeading, SettingRow } from './SettingsParts';
import { SvgIcon } from './SvgIcon';
import { TextButton } from './TextButton';
import { Toggle } from './Toggle';
import { TrackingSquare } from './TrackingSquare';

type Ready = Extract<AppState, { status: 'ready' }>;

type Props = {
  app: Ready;
  mode: 'onboarding' | 'settings';
  onDone: () => void;
  /** Onboarding only: "Şimdilik atla". */
  onSkip?: () => void;
};

/**
 * Bildirim tercihleri (NK-047). Every change is saved at once; asking for the
 * system permission and scheduling are Epic 08 (NK-052).
 */
export function NotificationPreferences({ app, mode, onDone, onSkip }: Props) {
  const { t } = useTranslation();
  const prefs = app.settings.notifications;
  const update = (change: Partial<NotificationSettings>) =>
    app
      .updateSettings((current) => ({
        ...current,
        notifications: { ...current.notifications, ...change },
      }))
      .catch(() => undefined);

  return (
    <>
      {mode === 'settings' ? (
        <BackHeader title={t('notifications.title')} fallback="/ayarlar" />
      ) : (
        <OnboardingSteps current={2} />
      )}
      <View style={styles.icon}>
        <SvgIcon name="bell" size={56} color={tokens.colors.primary} />
      </View>
      <View style={styles.centre}>
        <Text accessibilityRole="header" style={styles.heading}>
          {t('notifications.heading')}
        </Text>
        <Text style={styles.muted}>{t('notifications.subtitle')}</Text>
      </View>
      {/* In onboarding the system asks at "Hazırım"; Android reports
          "denied" before the first question, so no status row there. */}
      {mode === 'settings' && <ReminderStatus enabled={prefs.enabled} />}
      <SettingRow label={t('notifications.enabled')}>
        <Toggle
          label={t('notifications.enabled')}
          value={prefs.enabled}
          onChange={(enabled) => update({ enabled })}
        />
      </SettingRow>
      {prefs.enabled && (
        <>
          <SectionHeading>{t('notifications.which')}</SectionHeading>
          <View style={styles.five}>
            {PRAYERS.map((prayer) => (
              <View key={prayer} style={styles.column}>
                <Text
                  style={styles.label}
                  importantForAccessibility="no"
                  accessibilityElementsHidden
                >
                  {t(`prayers.${prayer}`)}
                </Text>
                <TrackingSquare
                  label={t('notifications.prayer', {
                    prayer: t(`prayers.${prayer}`),
                  })}
                  recorded={prefs.prayers[prayer]}
                  onPress={() =>
                    update({
                      prayers: {
                        ...prefs.prayers,
                        [prayer]: !prefs.prayers[prayer],
                      },
                    })
                  }
                />
              </View>
            ))}
          </View>
          <SectionHeading>{t('notifications.timing')}</SectionHeading>
          <View accessibilityRole="radiogroup">
            {NOTIFICATION_LEAD_MINUTES.map((minutes) => (
              <RadioRow
                key={minutes}
                label={t(`notifications.lead.${minutes}`)}
                selected={prefs.leadMinutes === minutes}
                onPress={() => update({ leadMinutes: minutes })}
              />
            ))}
          </View>
          <SettingRow label={t('notifications.sound')} select>
            <Select
              label={t('notifications.sound')}
              value={prefs.sound}
              options={NOTIFICATION_SOUNDS.map((sound) => ({
                value: sound,
                label: t(`notifications.sounds.${sound}`),
              }))}
              onChange={(sound) => update({ sound })}
            />
          </SettingRow>
          <SettingRow
            label={t('notifications.endReminder')}
            detail={t('notifications.endReminderDetail')}
          >
            <Toggle
              label={t('notifications.endReminder')}
              value={prefs.endReminder}
              onChange={(endReminder) => update({ endReminder })}
            />
          </SettingRow>
        </>
      )}
      <Button
        label={
          mode === 'settings' ? t('notifications.done') : t('onboarding.ready')
        }
        onPress={onDone}
      />
      {mode === 'onboarding' && onSkip && (
        <TextButton label={t('onboarding.skip')} onPress={onSkip} />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  icon: { alignItems: 'center', marginTop: tokens.spacing.sm },
  centre: { alignItems: 'center', gap: 6 },
  heading: {
    color: tokens.colors.text,
    fontSize: 25,
    fontWeight: '600',
    textAlign: 'center',
  },
  muted: { color: tokens.colors.muted, fontSize: 14, textAlign: 'center' },
  five: { flexDirection: 'row' },
  column: { flex: 1, alignItems: 'center' },
  label: { color: tokens.colors.text, fontSize: 11 },
});
