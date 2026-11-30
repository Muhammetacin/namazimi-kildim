import { useTranslation } from 'react-i18next';
import { layoutIsRtl } from '../i18n';

/** True when rows are drawn right-to-left (Arabic, NK-049). */
export function useLayoutRtl(): boolean {
  const { i18n } = useTranslation();
  return layoutIsRtl(i18n.language);
}
