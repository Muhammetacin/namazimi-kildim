import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button } from '../../src/components/Button';
import { EmptyState } from '../../src/components/EmptyState';
import { LanguageList } from '../../src/components/LanguageList';
import { OnboardingSteps } from '../../src/components/OnboardingSteps';
import { Screen } from '../../src/components/Screen';
import { FitBox } from '../../src/components/fit';
import {
  WELCOME_DIAL_ASPECT,
  WelcomeDial,
} from '../../src/components/WelcomeDial';
import { useApp } from '../../src/services/app-context';
import { tokens } from '../../src/theme/tokens';
import { useHeadingFont } from '../../src/services/fonts';

/** Karşılama (NK-044) with the language choice (NK-045), step 1/3. */
export default function Welcome() {
  const heading = useHeadingFont();
  const app = useApp();
  const router = useRouter();
  const { t } = useTranslation();
  if (app.status !== 'ready') {
    return (
      <Screen>
        <EmptyState title={t('common.loading')} />
      </Screen>
    );
  }
  return (
    <Screen>
      <OnboardingSteps current={0} />
      {/* The dial takes the height left over; on short windows it shrinks
          or disappears, so the screen never scrolls. */}
      <FitBox aspect={WELCOME_DIAL_ASPECT} maxWidth={250}>
        {(width) =>
          width >= 72 ? (
            <WelcomeDial
              width={width}
              label={t('onboarding.welcome.dialLabel')}
            />
          ) : null
        }
      </FitBox>
      <View style={styles.centre}>
        <Text accessibilityRole="header" style={[styles.title, heading]}>
          {t('app.name')}
        </Text>
        <Text style={[styles.tagline, styles.centreText]}>
          {t('app.tagline')}
        </Text>
        <Text style={styles.muted}>{t('onboarding.welcome.subtitle')}</Text>
      </View>
      <Text style={styles.tagline}>{t('onboarding.welcome.language')}</Text>
      <LanguageList
        value={app.settings.language}
        onChange={(language) =>
          app
            .updateSettings((current) => ({ ...current, language }))
            .catch(() => undefined)
        }
      />
      <Button
        label={t('onboarding.continue')}
        onPress={() => router.push('/onboarding/konum')}
      />
      <Text style={styles.muted}>{t('onboarding.welcome.privacy')}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  centre: { alignItems: 'center', gap: 6 },
  title: {
    color: tokens.colors.primary,
    fontSize: 25,
    lineHeight: 31,
    fontWeight: '600',
    textAlign: 'center',
  },
  centreText: { textAlign: 'center' },
  tagline: { color: tokens.colors.text, fontSize: 16, fontWeight: '700' },
  muted: { color: tokens.colors.muted, fontSize: 14, textAlign: 'center' },
});
