import { useTranslation } from 'react-i18next';
import { EmptyState } from '../src/components/EmptyState';
import { Screen } from '../src/components/Screen';
import { ScreenHeader } from '../src/components/ScreenHeader';

/** Placeholder until the tracking screen (Epic 06). */
export default function Tracking() {
  const { t } = useTranslation();
  return (
    <Screen>
      <ScreenHeader title={t('tracking.title')} />
      <EmptyState title={t('tracking.empty')} />
    </Screen>
  );
}
