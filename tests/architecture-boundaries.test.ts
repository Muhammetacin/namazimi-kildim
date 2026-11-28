import path from 'node:path';
import { Linter } from 'eslint';

// eslint.config.js is CommonJS; required directly so ESLint's async config
// loader is not needed inside Jest.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const config = require('../eslint.config.js');
const root = path.resolve(__dirname, '..');

function restrictedImports(file: string, code: string): string[] {
  const linter = new Linter({ configType: 'flat', cwd: root });
  return linter
    .verify(code, config, path.join(root, file))
    .filter((message) =>
      ['no-restricted-imports', 'no-console'].includes(message.ruleId ?? ''),
    )
    .map((message) => message.ruleId as string);
}

test.each([
  ['src/domain/x.ts', "import { openDatabaseAsync } from 'expo-sqlite';"],
  ['src/domain/x.ts', "import { View } from 'react-native';"],
  ['src/domain/x.ts', "import type { Storage } from '../application/storage';"],
  [
    'src/application/x.ts',
    "import { openAppStorage } from '../infrastructure/storage/open-storage';",
  ],
  ['src/application/x.ts', "import { useState } from 'react';"],
  ['app/x.tsx', "import { openDatabaseAsync } from 'expo-sqlite';"],
  [
    'app/x.tsx',
    "import { openSqliteStorage } from '../src/infrastructure/storage/sqlite-storage';",
  ],
  [
    'src/components/x.tsx',
    "import { openIndexedDbStorage } from '../infrastructure/storage/indexeddb-storage';",
  ],
])('%s may not use: %s', (file, code) => {
  expect(restrictedImports(file, code)).toEqual(['no-restricted-imports']);
});

test.each([
  ['src/application/x.ts', "import { PRAYERS } from '../domain/prayer';"],
  [
    'src/infrastructure/x.ts',
    "import { openDatabaseAsync } from 'expo-sqlite';",
  ],
  [
    'src/services/x.ts',
    "import { openAppStorage } from '../infrastructure/storage/open-storage';",
  ],
  [
    'app/x.tsx',
    "import { useStorage } from '../src/services/storage-context';",
  ],
])('%s may use: %s', (file, code) => {
  expect(restrictedImports(file, code)).toEqual([]);
});

test('console logging is not allowed in application code', () => {
  expect(
    restrictedImports('src/application/x.ts', 'console.log(1);\n'),
  ).toEqual(['no-console']);
});
