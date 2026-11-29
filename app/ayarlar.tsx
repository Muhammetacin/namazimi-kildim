import { useRouter } from 'expo-router';
import { StyleSheet, Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button } from '../src/components/Button';
import { Screen } from '../src/components/Screen';
import { tokens } from '../src/theme/tokens';

/** Placeholder until the settings screen (Epic 07, NK-048). */
export default function Settings() {
  const router = useRouter();
  const { t } = useTranslation();

  return (
    <Screen>
      <Text accessibilityRole="header" style={styles.heading}>
        {t('settings.title')}
      </Text>
      <Button
        label={t('common.back')}
        onPress={() =>
          router.canGoBack() ? router.back() : router.replace('/')
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: {
    color: tokens.colors.primary,
    fontSize: tokens.typography.heading,
  },
});
