import type { Language } from '../domain/settings';

/** Public site (GitHub Pages, NK-063). */
export const SITE_URL = 'https://muhammetacin.github.io/namazimi-kildim/';

/** Privacy policy in eight languages (NK-068); opens at the app language. */
export function privacyPolicyUrl(language: Language): string {
  return `${SITE_URL}privacy/#${language}`;
}
