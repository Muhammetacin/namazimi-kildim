import type { Language } from '../domain/settings';
import type { FlagCode } from './LanguageFlag';

/**
 * Language choices of v1.3. Names are autonyms (each language in its own
 * script), so they are not translated.
 */
export const LANGUAGE_OPTIONS: readonly {
  language: Language;
  name: string;
  flag: FlagCode;
}[] = [
  { language: 'tr', name: 'Türkçe', flag: 'TR' },
  { language: 'en', name: 'English', flag: 'GB' },
  { language: 'nl', name: 'Nederlands', flag: 'BE' },
  { language: 'fr', name: 'Français', flag: 'FR' },
  { language: 'de', name: 'Deutsch', flag: 'DE' },
  { language: 'ar', name: 'العربية', flag: 'SA' },
  { language: 'it', name: 'Italiano', flag: 'IT' },
  { language: 'es', name: 'Español', flag: 'ES' },
];
