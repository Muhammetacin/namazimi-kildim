import { HEADING_FONTS, headingFontFor } from '../src/theme/fonts';

test('El Messiri for Latin languages, Amiri for Arabic (NK-099)', () => {
  for (const language of ['tr', 'en', 'nl', 'de', 'fr', 'es', 'it'])
    expect(headingFontFor(language)).toBe(HEADING_FONTS.latin);
  expect(headingFontFor('ar')).toBe(HEADING_FONTS.arabic);
});
