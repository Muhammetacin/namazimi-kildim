import { expect, test, type Page } from '@playwright/test';

/**
 * Service worker (NK-060, NK-061): after one online visit the app starts
 * offline, also on a deep link, and keeps its data. Chromium and WebKit;
 * Playwright's Firefox does not run service workers in automation.
 */
test.skip(
  ({ browserName }) => browserName === 'firefox',
  'No service workers in Playwright Firefox',
);

const visible = (page: Page, text: string) =>
  page.getByText(text, { exact: true }).locator('visible=true').first();

test('starts offline after the first visit, with its data', async ({
  page,
  context,
}) => {
  await page.goto('./');
  // A choice made online must survive the offline start (IndexedDB).
  await visible(page, 'English').click();
  await expect(visible(page, 'Continue →')).toBeVisible();
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  // Wait until the page is controlled (clients.claim after activation).
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true);
  await page.reload();
  await expect(visible(page, 'Namazımı Kıldım!')).toBeVisible();
  await expect(visible(page, 'Continue →')).toBeVisible();
  await page.goto('takip/2026-11-28');
  await expect(visible(page, 'Day details')).toBeVisible();
  // City search works offline: the dataset is part of the precache.
  await page.goto('onboarding/konum');
  await page.getByLabel('Search city or country').fill('Istanbul');
  await expect(
    page.getByRole('radio', { name: /^Istanbul, / }).first(),
  ).toBeVisible();
  // The privacy policy stays its own page, also offline.
  await page.goto('privacy/');
  await expect(
    page.getByRole('heading', { name: 'Privacy Policy' }),
  ).toBeVisible();
  await context.setOffline(false);
});
