import { isPhoneLandscape } from '../src/components/RotateNotice';

test('only a sideways touch screen counts as a phone in landscape', () => {
  expect(isPhoneLandscape(844, 390, true)).toBe(true);
  expect(isPhoneLandscape(390, 844, true)).toBe(false);
  // Tablets in landscape and laptop windows keep the app.
  expect(isPhoneLandscape(1180, 820, true)).toBe(false);
  expect(isPhoneLandscape(1366, 400, false)).toBe(false);
});
