import { useTranslation } from 'react-i18next';
import type { StorageErrorKind } from '../application/storage';
import { EmptyState } from './EmptyState';
import { Screen } from './Screen';

type Props = { kind: StorageErrorKind; onRetry: () => void };

/** Every message states that no data was deleted: no adapter deletes on failure. */
export function StorageErrorScreen({ kind, onRetry }: Props) {
  const { t } = useTranslation();
  return (
    <Screen>
      <EmptyState
        tone="alert"
        title={t('storageError.title')}
        body={t(`storageError.${kind}`)}
        action={{ label: t('common.retry'), onPress: onRetry }}
      />
    </Screen>
  );
}
