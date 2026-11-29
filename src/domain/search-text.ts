const TURKISH: Record<string, string> = {
  İ: 'i',
  I: 'i',
  ı: 'i',
  ß: 'ss',
  ø: 'o',
  Ø: 'o',
  æ: 'ae',
  Æ: 'ae',
  œ: 'oe',
  Œ: 'oe',
  đ: 'd',
  Đ: 'd',
  ł: 'l',
  Ł: 'l',
};

/**
 * Normalizes text for case- and accent-insensitive search. Turkish dotted and
 * dotless i both fold to "i", so "istanbul", "İSTANBUL" and "Istanbul" match;
 * ş/ğ/ç/ö/ü fold to s/g/c/o/u. Arabic and other scripts are kept.
 */
export function foldForSearch(text: string): string {
  return text
    .replace(/[İIıßøØæÆœŒđĐłŁ]/g, (char) => TURKISH[char] ?? char)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .normalize('NFC')
    .toLowerCase()
    .replace(/[\s\-‐–—'’`´.,;:()/\\&+]+/g, ' ')
    .trim();
}
