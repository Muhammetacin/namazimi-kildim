import fs from 'node:fs';
import path from 'node:path';
import {
  applyDirection,
  createI18n,
  isRtl,
  languageFromDevice,
  resources,
} from '../src/i18n';
import tr from '../src/i18n/locales/tr.json';

test('Turkish is the source; other languages fall back to it', () => {
  const i18n = createI18n('nl', () => undefined);
  expect(i18n.t('tabs.home')).toBe('Saat');
  expect(Object.keys(resources)).toEqual(['tr', 'en', 'nl', 'fr', 'de', 'ar']);
  for (const language of ['en', 'nl', 'fr', 'de', 'ar'] as const) {
    expect(resources[language].translation).toEqual({});
  }
});

test('a missing key is reported with its name', () => {
  const report = jest.fn();
  const i18n = createI18n('tr', report);
  expect(i18n.t('does.not.exist')).toBe('does.not.exist');
  expect(report).toHaveBeenCalledWith(
    expect.stringContaining('tr'),
    'does.not.exist',
  );
});

test('language changes at runtime', async () => {
  const i18n = createI18n('tr', () => undefined);
  await i18n.changeLanguage('de');
  expect(i18n.language).toBe('de');
});

test('device language: first supported, else Turkish', () => {
  expect(
    languageFromDevice([{ languageCode: 'pl' }, { languageCode: 'nl' }]),
  ).toBe('nl');
  expect(languageFromDevice([{ languageCode: 'ja' }])).toBe('tr');
  expect(languageFromDevice([])).toBe('tr');
});

test('RTL flag for Arabic; native reload needed only when the direction changes', () => {
  expect(isRtl('ar')).toBe(true);
  expect(isRtl('tr')).toBe(false);
  const manager = { isRTL: false, allowRTL: jest.fn(), forceRTL: jest.fn() };
  expect(applyDirection('tr', manager)).toBe(false);
  expect(applyDirection('ar', manager)).toBe(true);
  expect(manager.forceRTL).toHaveBeenCalledWith(true);
  expect(manager.allowRTL).toHaveBeenCalledWith(true);
});

// --- Static checks over the UI source ---------------------------------
const root = path.join(__dirname, '..');
const uiFiles = ['app', 'src/components']
  .flatMap((dir) =>
    fs.readdirSync(path.join(root, dir)).map((file) => path.join(dir, file)),
  )
  .filter((file) => file.endsWith('.tsx') || file.endsWith('.ts'));

function hasKey(key: string): boolean {
  let node: unknown = tr;
  for (const part of key.split('.')) {
    if (typeof node !== 'object' || node === null || !(part in node))
      return false;
    node = (node as Record<string, unknown>)[part];
  }
  return node !== undefined;
}

test('every literal translation key used in the UI exists in Turkish', () => {
  const missing: string[] = [];
  for (const file of uiFiles) {
    const source = fs.readFileSync(path.join(root, file), 'utf8');
    for (const match of source.matchAll(/\bt\(\s*'([a-zA-Z0-9_.]+)'/g)) {
      if (!hasKey(match[1])) missing.push(`${file}: ${match[1]}`);
    }
  }
  expect(missing).toEqual([]);
});

// The diagnose screen shows fixed test markers for the smoke tests.
const TEXT_EXEMPT = new Set(['app/diagnose.tsx']);

test('UI files contain no hard-coded user-facing text', () => {
  const found: string[] = [];
  for (const file of uiFiles.filter(
    (f) => f.endsWith('.tsx') && !TEXT_EXEMPT.has(f),
  )) {
    const source = fs.readFileSync(path.join(root, file), 'utf8');
    // JSX text children with letters, e.g. <Text>Ayarlar</Text>
    for (const match of source.matchAll(
      />\s*([^<>{}\n]*[A-Za-zÇĞİÖŞÜçğıöşü]{2,}[^<>{}\n]*)\s*</g,
    )) {
      found.push(`${file}: ${match[1].trim()}`);
    }
    // Literal label/title props, e.g. label="Geri"
    for (const match of source.matchAll(
      /\b(label|title|accessibilityLabel|placeholder)="([^"]+)"/g,
    )) {
      found.push(`${file}: ${match[1]}="${match[2]}"`);
    }
  }
  expect(found).toEqual([]);
});
