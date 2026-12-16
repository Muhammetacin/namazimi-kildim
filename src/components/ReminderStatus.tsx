import { Platform, Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useReminders } from '../services/reminders';
import { makeStyles } from '../theme/theme';
import { LinkRow, SettingRow } from './SettingsParts';

/**
 * Notification permission and Android exact-alarm state (NK-052, NK-053),
 * shown in Ayarlar and on the Bildirimler screen. On the web: why there are
 * no reminders (NK-057).
 */
export function ReminderStatus({ enabled }: { enabled: boolean }) {
  const styles = useStyles();
  const { t } = useTranslation();
  const reminders = useReminders();
  const { permission, exactAlarm } = reminders;
  if (permission === null) return null;
  if (permission === 'unsupported')
    return (
      <Text style={styles.info} accessibilityRole="text">
        {t('notifications.permission.web')}
      </Text>
    );
  if (!enabled) return null;
  const label = t('notifications.permission.label');
  return (
    <>
      {permission === 'granted' ? (
        <SettingRow
          label={label}
          detail={t('notifications.permission.granted')}
        />
      ) : (
        <LinkRow
          label={label}
          detail={t(`notifications.permission.${permission}`)}
          onPress={() =>
            void (permission === 'blocked'
              ? reminders.openAppSettings()
              : reminders.request())
          }
        />
      )}
      {permission === 'granted' &&
        Platform.OS === 'android' &&
        exactAlarm !== null &&
        exactAlarm !== 'notNeeded' &&
        (exactAlarm === 'granted' ? (
          <SettingRow
            label={t('notifications.permission.exactLabel')}
            detail={t('notifications.permission.exactGranted')}
          />
        ) : (
          <LinkRow
            label={t('notifications.permission.exactLabel')}
            detail={t('notifications.permission.exactDenied')}
            onPress={() => void reminders.openExactAlarmSettings()}
          />
        ))}
    </>
  );
}

const useStyles = makeStyles((c) => ({
  info: { color: c.muted, fontSize: 13 },
}));
