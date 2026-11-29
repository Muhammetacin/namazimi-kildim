import { createInstance, type i18n as I18n } from 'i18next';
import { I18nManager, Platform } from 'react-native';
import { initReactI18next } from 'react-i18next';
import { LANGUAGES, type Language } from '../domain/settings';
import ar from './locales/ar.json';
import de from './locales/de.json';
import en from './locales/en.json';
import es from './locales/es.json';
import fr from './locales/fr.json';
import it from './locales/it.json';
import nl from './locales/nl.json';
import tr from './locales/tr.json';

/**
 * Turkish is the source language. The other languages are skeletons until
 * NK-049; a missing key falls back to Turkish.
 */
export const SOURCE_LANGUAGE: Language = 'tr';
export const RTL_LANGUAGES: readonly Language[] = ['ar'];

export const resources = {
  tr: { translation: tr },
  en: { translation: en },
  nl: { translation: nl },
  fr: { translation: fr },
  de: { translation: de },
  ar: { translation: ar },
  it: { translation: it },
  es: { translation: es },
} as const;

export type MissingKeyReporter = (language: string, key: string) => void;

/** Reports missing keys in development; never logs user data, only keys. */
const devReporter: MissingKeyReporter = (language, key) => {
  if (typeof __DEV__ !== 'undefined' && __DEV__) {
    // eslint-disable-next-line no-console -- development-only, key names only
    console.warn(`[i18n] missing "${key}" for ${language}`);
  }
};

export function isLanguage(value: unknown): value is Language {
  return (LANGUAGES as readonly unknown[]).includes(value);
}

/** Picks the first supported device language, else Turkish. */
export function languageFromDevice(
  locales: readonly { languageCode: string | null }[],
): Language {
  const match = locales.map((l) => l.languageCode).find(isLanguage);
  return match ?? SOURCE_LANGUAGE;
}

export function isRtl(language: Language): boolean {
  return RTL_LANGUAGES.includes(language);
}

/**
 * Applies the layout direction. Native platforms only switch direction after
 * a reload; returns true when a reload is needed.
 */
export function applyDirection(
  language: Language,
  manager: Pick<
    typeof I18nManager,
    'isRTL' | 'allowRTL' | 'forceRTL'
  > = I18nManager,
): boolean {
  const rtl = isRtl(language);
  if (Platform.OS === 'web') {
    // The browser applies `dir` at once; CSS flexbox mirrors rows (NK-049).
    const root = globalThis.document?.documentElement;
    if (root) {
      root.dir = rtl ? 'rtl' : 'ltr';
      root.lang = language;
    }
    return false;
  }
  manager.allowRTL(true);
  if (manager.isRTL === rtl) return false;
  manager.forceRTL(rtl);
  return true;
}

export function createI18n(
  language: Language = SOURCE_LANGUAGE,
  reportMissing: MissingKeyReporter = devReporter,
): I18n {
  const instance = createInstance();
  void instance.use(initReactI18next).init({
    resources,
    lng: language,
    fallbackLng: SOURCE_LANGUAGE,
    supportedLngs: [...LANGUAGES],
    initAsync: false,
    interpolation: { escapeValue: false },
    returnNull: false,
    saveMissing: true,
    missingKeyHandler: (languages, _namespace, key) => {
      reportMissing(languages.join(','), key);
    },
  });
  return instance;
}

/**
 * Direction the layout is actually drawn in: on native it only changes after
 * a restart, so arrows follow I18nManager; on the web it follows the language.
 */
export function layoutIsRtl(language: string): boolean {
  if (Platform.OS === 'web') return isLanguage(language) && isRtl(language);
  return I18nManager.isRTL;
}
