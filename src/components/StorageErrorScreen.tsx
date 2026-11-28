import { StyleSheet, Text } from 'react-native';
import type { StorageErrorKind } from '../application/storage';
import { tokens } from '../theme/tokens';
import { Button } from './Button';
import { Screen } from './Screen';

// Turkish copy until NK-074 externalizes texts. Every message states that no
// data was deleted, because no adapter deletes data on failure.
export const storageErrorMessages: Record<StorageErrorKind, string> = {
  quota:
    'Cihazda yer kalmadı. Kayıtlarınız silinmedi; biraz yer açıp tekrar deneyin.',
  corrupt:
    'Kayıtlar okunamadı. Verileriniz silinmedi; uygulamayı yeniden başlatıp tekrar deneyin.',
  unavailable:
    'Kayıt alanı açılamadı. Verileriniz silinmedi. Tarayıcıda gizli gezinme açıksa normal bir pencere kullanın.',
  unsupportedVersion:
    'Kayıtlar uygulamanın daha yeni bir sürümüyle oluşturulmuş. Verileriniz silinmedi; uygulamayı güncelleyin.',
};

export const STORAGE_ERROR_TITLE = 'Kayıtlar açılamadı';

type Props = { kind: StorageErrorKind; onRetry: () => void };

export function StorageErrorScreen({ kind, onRetry }: Props) {
  return (
    <Screen>
      <Text accessibilityRole="header" style={styles.heading}>
        {STORAGE_ERROR_TITLE}
      </Text>
      <Text accessibilityRole="alert" style={styles.body}>
        {storageErrorMessages[kind]}
      </Text>
      <Button label="Tekrar dene" onPress={onRetry} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: {
    color: tokens.colors.primary,
    fontSize: tokens.typography.heading,
    fontWeight: '600',
  },
  body: { color: tokens.colors.text, fontSize: tokens.typography.body },
});
