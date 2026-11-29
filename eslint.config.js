const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

const platform = ['react', 'react-native', 'react-native-*', 'expo', 'expo-*'];
const storageLibraries = ['expo-sqlite', 'fake-indexeddb', 'sql.js'];
const layer = (name) => [`**/${name}`, `**/${name}/**`];

function restrict(group, message) {
  return {
    'no-restricted-imports': ['error', { patterns: [{ group, message }] }],
  };
}

module.exports = defineConfig([
  ...expoConfig,
  {
    ignores: [
      'dist/**',
      'coverage/**',
      '.expo/**',
      'android/**',
      'ios/**',
      'src/infrastructure/cities/cities-data.ts',
    ],
  },
  // Personal prayer data must never be logged.
  { files: ['app/**', 'src/**'], rules: { 'no-console': 'error' } },
  {
    files: ['src/domain/**'],
    rules: restrict(
      [
        ...platform,
        ...layer('application'),
        ...layer('infrastructure'),
        ...layer('services'),
        ...layer('components'),
      ],
      'Domain is pure: no platform, UI, application or infrastructure imports.',
    ),
  },
  {
    files: ['src/application/**'],
    rules: restrict(
      [
        ...platform,
        ...layer('infrastructure'),
        ...layer('services'),
        ...layer('components'),
      ],
      'Application depends on domain and its own ports only.',
    ),
  },
  {
    files: ['app/**', 'src/components/**', 'src/theme/**'],
    rules: restrict(
      [...storageLibraries, ...layer('infrastructure')],
      'UI must not import platform storage; use src/services.',
    ),
  },
]);
