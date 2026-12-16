/**
 * Heading fonts (NK-099, owner decision 2026-12-16): El Messiri for Latin
 * languages, Amiri for Arabic. Body text stays in the system font.
 */
export const HEADING_FONTS = {
  latin: 'ElMessiri_600SemiBold',
  arabic: 'Amiri_700Bold',
} as const;

export type HeadingFontFamily =
  (typeof HEADING_FONTS)[keyof typeof HEADING_FONTS];

/** The heading font of a UI language. */
export function headingFontFor(language: string): HeadingFontFamily {
  return language === 'ar' ? HEADING_FONTS.arabic : HEADING_FONTS.latin;
}
