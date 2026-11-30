import { defineConfig, devices } from '@playwright/test';

/**
 * Browser tests of the web export (NK-064): Chromium, Firefox and WebKit
 * (Safari's engine). `pnpm build:web` first; the server mimics GitHub Pages.
 */
const chromePath = process.env.CHROME_PATH;

export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  retries: process.env.CI ? 1 : 0,
  // A test that needs its retry fails the run: flakiness is a bug.
  failOnFlakyTests: !!process.env.CI,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:8765/namazimi-kildim/',
    locale: 'tr-TR',
    timezoneId: 'Europe/Brussels',
    viewport: { width: 390, height: 844 },
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'node scripts/serve-pages.js dist 8765',
    url: 'http://localhost:8765/namazimi-kildim/',
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 390, height: 844 },
        ...(chromePath
          ? { launchOptions: { executablePath: chromePath } }
          : {}),
      },
    },
    {
      name: 'firefox',
      use: {
        ...devices['Desktop Firefox'],
        viewport: { width: 390, height: 844 },
      },
    },
    { name: 'webkit', use: { ...devices['iPhone 13'] } },
  ],
});
