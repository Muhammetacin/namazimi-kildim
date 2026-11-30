import { expect, test, type Page } from '@playwright/test';

/** Visible element with exactly this text (stack screens keep hidden ones). */
const visible = (page: Page, text: string) =>
  page.getByText(text, { exact: true }).locator('visible=true').first();

async function finishOnboarding(page: Page) {
  await page.goto('./');
  await visible(page, 'Türkçe').click();
  await visible(page, 'Devam et →').click();
  await page.getByLabel('Şehir veya ülke ara').fill('Gent');
  await page
    .getByRole('radio', { name: /^Gent, Belçika/ })
    .first()
    .click();
  await expect(
    page.getByRole('radio', { name: /Gent, Belçika.*Seçili konum/ }),
  ).toBeVisible();
  await visible(page, 'Devam et →').click();
  await visible(page, 'Hazırım →').click();
  await expect(visible(page, 'Bugün')).toBeVisible();
}

test('first visit: onboarding to the clock; flags are drawn, not emoji', async ({
  page,
}) => {
  await page.goto('./');
  await expect(visible(page, 'Namazımı Kıldım!')).toBeVisible();
  // NK-045/NK-064: SVG flags, so Windows shows flags instead of letters.
  await expect(page.getByTestId('flag-TR').first()).toBeAttached();
  await expect(page.getByTestId('flag-SA').first()).toBeAttached();
  await finishOnboarding(page);
  await expect(page.locator('body')).not.toContainText('Kayıtlar açılamadı');
});

test('direct URLs, reload and deep links work (GitHub Pages fallback)', async ({
  page,
}) => {
  await finishOnboarding(page);
  await page.goto('takip');
  await expect(visible(page, 'Namaz Takibi')).toBeVisible();
  await page.reload();
  await expect(visible(page, 'Namaz Takibi')).toBeVisible();
  await page.goto('vakitler');
  await expect(visible(page, 'Namaz Vakitleri')).toBeVisible();
  await page.goto('ayarlar');
  await expect(visible(page, 'Ayarlar')).toBeVisible();
  await page.goto('ayarlar/bildirimler');
  // NK-057: the web explains that reminders only work in the app.
  await expect(
    visible(
      page,
      'Hatırlatmalar yalnızca iOS ve Android uygulamasında çalışır; tarayıcıda bildirim gönderilmez.',
    ),
  ).toBeVisible();
});

test('a heatmap day opens the day detail and records persist after reload', async ({
  page,
}) => {
  await finishOnboarding(page);
  await page.goto('takip');
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Brussels',
  }).format(new Date());
  await page.getByTestId(`heat-${today}`).locator('visible=true').click();
  await expect(visible(page, 'Gün Detayı')).toBeVisible();
  const box = page
    .getByRole('checkbox', { name: /^Sabah, / })
    .locator('visible=true')
    .last();
  await box.click();
  await expect(page.getByLabel('1/5 namaz kılındı')).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('1/5 namaz kılındı')).toBeVisible();
});

test('manifest and icons for installation (NK-059)', async ({
  page,
  request,
}) => {
  await page.goto('./');
  const href = await page.locator('link[rel="manifest"]').getAttribute('href');
  expect(href).toBe('/namazimi-kildim/manifest.webmanifest');
  const manifest = await (await request.get(href!)).json();
  expect(manifest).toMatchObject({
    display: 'standalone',
    start_url: '/namazimi-kildim/',
    scope: '/namazimi-kildim/',
    theme_color: '#086347',
    background_color: '#F5EEE3',
  });
  const sizes = manifest.icons.map(
    (i: { sizes: string; purpose: string }) => `${i.sizes}:${i.purpose}`,
  );
  expect(sizes).toEqual(['192x192:any', '512x512:any', '512x512:maskable']);
  for (const icon of manifest.icons)
    expect((await request.get(icon.src)).ok()).toBe(true);
  const touch = await page
    .locator('link[rel="apple-touch-icon"]')
    .getAttribute('href');
  expect((await request.get(touch!)).ok()).toBe(true);
});

test('privacy policy: public page in eight languages (NK-068)', async ({
  page,
}) => {
  await page.goto('privacy/');
  await expect(
    page.getByRole('heading', { name: 'Gizlilik Politikası' }),
  ).toBeVisible();
  for (const lang of ['tr', 'en', 'nl', 'fr', 'de', 'ar', 'it', 'es'])
    await expect(page.locator(`section#${lang}[lang="${lang}"]`)).toHaveCount(
      1,
    );
  await expect(page.locator('section#ar')).toHaveAttribute('dir', 'rtl');
  // Not the app shell.
  await expect(page.locator('#root')).toHaveCount(0);
});
