import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { EmptyState } from '../../src/components/EmptyState';
import { NotificationPreferences } from '../../src/components/NotificationPreferences';
import { Screen } from '../../src/components/Screen';
import { useApp } from '../../src/services/app-context';
import { useReminders } from '../../src/services/reminders';

/**
 * Onboarding step 3/3 (NK-047). Finishing or skipping completes onboarding
 * (NK-050); skipping turns reminders off until they are enabled in Ayarlar.
 */
export default function OnboardingNotifications() {
  const app = useApp();
  const router = useRouter();
  const reminders = useReminders();
  const { t } = useTranslation();
  if (app.status !== 'ready') {
    return (
      <Screen>
        <EmptyState title={t('common.loading')} />
      </Screen>
    );
  }
  const finish = async (skip: boolean) => {
    try {
      if (skip) {
        await app.updateSettings((current) => ({
          ...current,
          notifications: { ...current.notifications, enabled: false },
        }));
      } else if (app.settings.notifications.enabled) {
        // The system asks at this moment, right after the user chose
        // reminders (NK-052). Refusing is fine: the app works without them.
        // A failing request must not keep the user in onboarding.
        await reminders.request().catch(() => undefined);
      }
      await app.completeOnboarding();
    } finally {
      router.replace('/');
    }
  };
  return (
    <Screen>
      <NotificationPreferences
        app={app}
        mode="onboarding"
        onDone={() => void finish(false)}
        onSkip={() => void finish(true)}
      />
    </Screen>
  );
}
