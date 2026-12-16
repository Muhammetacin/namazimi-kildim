import { Platform, Text, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { PRAYERS } from '../domain/prayer';
import {
  NOTIFICATION_LEAD_MINUTES,
  NOTIFICATION_SOUNDS,
  type NotificationSettings,
} from '../domain/settings';
import type { AppState } from '../services/app-context';
import { tokens } from '../theme/tokens';
import { makeStyles, useColors } from '../theme/theme';
import { BackHeader } from './BackHeader';
import { Button } from './Button';
import { OnboardingSteps } from './OnboardingSteps';
import { Select } from './Select';
import { ReminderStatus } from './ReminderStatus';
import { NARROW_WIDTH, SectionHeading, SettingRow } from './SettingsParts';
import { Spacer, useFit } from './fit';
import { useReminders } from '../services/reminders';
import { SvgIcon } from './SvgIcon';
import { TextButton } from './TextButton';
import { Toggle } from './Toggle';
import { TrackingSquare } from './TrackingSquare';
import { useHeadingFont } from '../services/fonts';

type Ready = Extract<AppState, { status: 'ready' }>;

type Props = {
  app: Ready;
  mode: 'onboarding' | 'settings';
  /** Onboarding only: "Hazırım". */
  onDone?: () => void;
  /** Onboarding only: "Şimdilik atla". */
  onSkip?: () => void;
};

/**
 * Bildirim tercihleri (NK-047). Every change is saved at once; asking for the
 * system permission and scheduling are Epic 08 (NK-052).
 */
export function NotificationPreferences({ app, mode, onDone, onSkip }: Props) {
  const styles = useStyles();
  const colors = useColors();
  const heading = useHeadingFont();
  const { t } = useTranslation();
  const { compact } = useFit();
  const narrow = useWindowDimensions().width < NARROW_WIDTH;
  const reminders = useReminders();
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
      {/* Big bell and heading only in onboarding; Ayarlar has the plain
          screen title (NK-096). */}
      {!compact && mode === 'onboarding' && (
        <View style={styles.icon}>
          <SvgIcon name="bell" size={56} color={colors.primary} />
        </View>
      )}
      {mode === 'onboarding' && (
        <View style={styles.centre}>
          <Text accessibilityRole="header" style={[styles.heading, heading]}>
            {t('notifications.heading')}
          </Text>
          {!compact && (
            <Text style={styles.muted}>{t('notifications.subtitle')}</Text>
          )}
        </View>
      )}
      {/* In onboarding the system asks at "Hazırım"; Android reports
          "denied" before the first question, so no status row there. */}
      {mode === 'settings' && <ReminderStatus enabled={prefs.enabled} />}
      <SettingRow label={t('notifications.enabled')}>
        <Toggle
          label={t('notifications.enabled')}
          value={prefs.enabled}
          onChange={(enabled) => {
            void update({ enabled });
            // From Ayarlar, turning reminders on asks for the permission when
            // still possible; onboarding asks at "Hazırım" (NK-052).
            if (enabled && mode === 'settings') void reminders.request();
          }}
        />
      </SettingRow>
      {prefs.enabled && (
        <>
          {/* Short windows: the five named boxes speak for themselves. */}
          {!compact && (
            <SectionHeading>{t('notifications.which')}</SectionHeading>
          )}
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
                  feedback={false}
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
          {/* Narrow phones: timing and sound side by side, each label above
              its select, so the screen fits (2026-12-01). */}
          <View style={narrow ? styles.pair : undefined}>
            {/* A select instead of four radio rows: the screen must fit
                without scrolling (owner decision 2026-11-30). */}
            <View style={narrow ? styles.half : undefined}>
              <SettingRow label={t('notifications.timing')} select>
                <Select
                  label={t('notifications.timing')}
                  value={String(prefs.leadMinutes)}
                  options={NOTIFICATION_LEAD_MINUTES.map((minutes) => ({
                    value: String(minutes),
                    label: t(`notifications.lead.${minutes}`),
                  }))}
                  onChange={(value) =>
                    update({
                      leadMinutes: Number(
                        value,
                      ) as NotificationSettings['leadMinutes'],
                    })
                  }
                />
              </SettingRow>
            </View>
            <View style={narrow ? styles.half : undefined}>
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
            </View>
          </View>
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
      {/* iPhone: the current prayer on the Lock Screen and in the Dynamic
          Island (NK-110). */}
      {mode === 'settings' && Platform.OS === 'ios' && (
        <SettingRow
          label={t('notifications.liveActivity')}
          detail={t('notifications.liveActivityDetail')}
        >
          <Toggle
            label={t('notifications.liveActivity')}
            value={prefs.liveActivity}
            onChange={(liveActivity) => update({ liveActivity })}
          />
        </SettingRow>
      )}
      {/* From Ayarlar every change is saved at once and the back arrow
          returns: no "Tamam" (NK-095). */}
      {mode === 'onboarding' && (
        // "Şimdilik atla" above the green "Hazırım", stacked on every
        // screen (owner decision 2026-12-01).
        <>
          <Spacer />
          {onSkip && (
            <TextButton label={t('onboarding.skip')} onPress={onSkip} />
          )}
          <Button label={t('onboarding.ready')} onPress={() => onDone?.()} />
        </>
      )}
    </>
  );
}

const useStyles = makeStyles((c) => ({
  icon: { alignItems: 'center', marginTop: tokens.spacing.sm },
  centre: { alignItems: 'center', gap: 6 },
  heading: {
    color: c.text,
    fontSize: 25,
    lineHeight: 31,
    fontWeight: '600',
    textAlign: 'center',
  },
  muted: { color: c.muted, fontSize: 14, textAlign: 'center' },
  five: { flexDirection: 'row' },
  pair: { flexDirection: 'row', gap: tokens.spacing.sm },
  half: { flex: 1 },
  column: { flex: 1, alignItems: 'center' },
  label: { color: c.text, fontSize: 12 },
}));
