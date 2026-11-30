import { spawn, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { expect, test } from '@playwright/test';

/**
 * Update flow (NK-060): a new deployment is installed in the background,
 * the app offers "Yenile", and after it the new version runs and the old
 * cache is gone. Uses its own server on a copy of the export.
 */
test.skip(
  ({ browserName }) => browserName !== 'chromium',
  'Service-worker update checked in Chromium',
);

const PORT = 8790;
let dir: string;
let server: ChildProcess;

test.beforeAll(async ({ browserName }) => {
  // beforeAll also runs for skipped projects: start only for Chromium, so
  // parallel workers never compete for the port.
  if (browserName !== 'chromium') return;
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nk-update-'));
  fs.cpSync('dist', dir, { recursive: true });
  server = spawn('node', ['scripts/serve-pages.js', dir, String(PORT)], {
    stdio: 'ignore',
  });
  await new Promise((resolve) => setTimeout(resolve, 800));
});

test.afterAll(() => {
  server?.kill();
  if (dir) fs.rmSync(dir, { recursive: true, force: true });
});

test('a new version is offered and applied with Yenile', async ({ page }) => {
  const base = `http://localhost:${PORT}/namazimi-kildim/`;
  await page.goto(base);
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  const before = await page.evaluate(() => caches.keys());
  expect(before).toHaveLength(1);

  // "Deploy" a new version: a different service worker (new cache name).
  const sw = path.join(dir, 'sw.js');
  fs.writeFileSync(
    sw,
    fs
      .readFileSync(sw, 'utf8')
      .replace(/const VERSION = "([^"]+)"/, 'const VERSION = "$1-next"'),
  );
  await page.evaluate(async () =>
    (await navigator.serviceWorker.getRegistration())?.update(),
  );

  await expect(page.getByText('Uygulamanın yeni sürümü hazır.')).toBeVisible();
  await Promise.all([
    page.waitForEvent('load'),
    page.getByText('Yenile', { exact: true }).click(),
  ]);
  await expect(page.getByText('Uygulamanın yeni sürümü hazır.')).toHaveCount(0);
  await expect
    .poll(() => page.evaluate(() => caches.keys()))
    .toEqual([`${before[0]}-next`]);
});
