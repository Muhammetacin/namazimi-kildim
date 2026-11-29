import type { ReactNode } from 'react';
import { I18nextProvider } from 'react-i18next';
import { createI18n } from '../../src/i18n';
import tr from '../../src/i18n/locales/tr.json';

export const testI18n = createI18n('tr', () => undefined);
export const trText = tr;

export function WithI18n({ children }: { children: ReactNode }) {
  return <I18nextProvider i18n={testI18n}>{children}</I18nextProvider>;
}
