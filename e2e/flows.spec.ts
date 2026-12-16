import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/**
 * End-to-end flows (NK-065) with a fixed clock: Sunday 29 November 2026,
 * 13:00 in Brussels, so Öğle is the active prayer in every run.
 */
const NOW = new Date('2026-11-29T12:00:00Z');

const visible = (page: Page, text: string) =>
  page.getByText(text, { exact: true }).locator('visible=true').first();

async function onboard(page: Page) {
  await page.clock.setFixedTime(NOW);
  await page.goto('./');
  await visible(page, 'Türkçe').click();
  await visible(page, 'Devam et →').click();
  await page.getByLabel('Şehir veya ülke ara').fill('Gent');
  await page
    .getByRole('radio', { name: /^Gent, Belçika/ })
    .first()
    .click();
  await visible(page, 'Devam et →').click();
  await visible(page, 'Hazırım →').click();
  await expect(visible(page, 'Öğle Namazı')).toBeVisible();
}

test('a day: Kıldım, times, tracking, day detail and 12-hour clock', async ({
  page,
}) => {
  await onboard(page);
  await visible(page, '✓ Kıldım').click();
  await expect(visible(page, '✓ Elhamdülillah, kıldım')).toBeVisible();
  await expect(visible(page, '1/5')).toBeVisible();

  await page.goto('vakitler');
  await expect(
    page
      .getByRole('checkbox', { name: 'Öğle, 29 Kasım 2026', checked: true })
      .first(),
  ).toBeVisible();
  await expect(visible(page, 'Şu anki vakit')).toBeVisible();

  await page.goto('takip');
  await expect(page.getByLabel('29 Kasım 2026, 1/5')).toBeVisible();
  await expect(page.getByLabel('Bu ay kılınan: 1 Namaz')).toBeVisible();
  await page.getByLabel('29 Kasım 2026, 1/5').click();
  await expect(visible(page, 'Gün Detayı')).toBeVisible();
  await page
    .getByRole('checkbox', { name: 'İkindi, 29 Kasım 2026' })
    .locator('visible=true')
    .last()
    .click();
  await expect(page.getByLabel('2/5 namaz kılındı')).toBeVisible();
  await page.goBack();
  await expect(page.getByLabel('29 Kasım 2026, 2/5')).toBeVisible();
  await expect(page.getByLabel('Bu ay kılınan: 2 Namaz')).toBeVisible();

  await page.goto('ayarlar/genel');
  await page.getByLabel('Saat biçimi: 24 saat').click();
  await page.getByRole('radio', { name: '12 saat' }).click();
  await expect(page.getByLabel('Saat biçimi: 12 saat')).toBeVisible();
  await page.goto('vakitler');
  // \s: newer ICU puts a narrow no-break space (U+202F) before "PM".
  await expect(page.getByText(/\d{1,2}:\d{2}\s?PM/).first()).toBeVisible();
});

test('no future records: tomorrow can be viewed but not marked', async ({
  page,
}) => {
  await onboard(page);
  await page.goto('vakitler');
  await page.getByLabel('Sonraki gün').click();
  const box = page
    .getByRole('checkbox', { name: 'Sabah, 30 Kasım 2026' })
    .first();
  await expect(box).toBeDisabled();
});

/** Gent, 29 November 2026: 20 minutes before Akşam (16:50), a kerahat time. */
const KERAHAT_NOW = new Date('2026-11-29T15:30:00Z');

test('abdest guide: drop icon, Rabbi yessir, steps, Abdestimi aldım (NK-080–NK-083)', async ({
  page,
}) => {
  await onboard(page);
  await page.getByRole('button', { name: 'Abdest rehberi' }).click();
  await expect(visible(page, 'Abdest alıyorum')).toBeVisible();
  await expect(page.locator('[lang="ar"]').first()).toBeVisible();
  await expect(visible(page, '1/8 · Niyet ve besmele')).toBeVisible();
  await page.getByRole('button', { name: 'Sonraki adım' }).click();
  await page.getByRole('button', { name: 'Sonraki adım' }).click();
  await expect(visible(page, '3/8 · Ağız')).toBeVisible();
  await page.getByRole('button', { name: 'Önceki adım' }).click();
  await expect(visible(page, '2/8 · Eller')).toBeVisible();
  await visible(page, 'Abdestimi aldım').click();
  await expect(visible(page, 'Abdest alıyorum')).toBeHidden();
  // Nothing recorded: the day is still empty.
  await expect(visible(page, '0/5')).toBeVisible();
});

test('kerahat: red arcs always, "!" with tooltip only inside a window (NK-078, NK-079)', async ({
  page,
}) => {
  await onboard(page);
  await expect(page.getByTestId('kerahat-sunset')).toBeVisible();
  await expect(page.getByTestId('kerahat-badge')).toHaveCount(0);
  await page.clock.setFixedTime(KERAHAT_NOW);
  await page.reload();
  await page.getByTestId('kerahat-badge').click();
  await expect(visible(page, 'Kerahat vakti · 20 dk kaldı')).toBeVisible();
  await page.getByTestId('kerahat-badge').click();
  await expect(page.getByTestId('kerahat-tooltip')).toHaveCount(0);
});

test.describe('accessibility (NK-067)', () => {
  test.skip(
    ({ browserName }) => browserName !== 'chromium',
    'axe runs once, in Chromium',
  );

  test('no serious or critical axe findings on the main screens', async ({
    page,
  }) => {
    const check = async (name: string) => {
      const result = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();
      const blocking = result.violations
        .filter((v) => v.impact === 'serious' || v.impact === 'critical')
        .map(
          (v) =>
            `${name}: ${v.id} ${v.nodes.map((n) => n.html.slice(0, 160)).join(' | ')}`,
        );
      expect(blocking).toEqual([]);
    };
    await page.clock.setFixedTime(NOW);
    await page.goto('./');
    await check('welcome');
    await onboard(page);
    await check('saat');
    for (const [route, name] of [
      ['vakitler', 'vakitler'],
      ['takip', 'takip'],
      ['takip/2026-11-28', 'detay'],
      ['ayarlar', 'ayarlar'],
      ['ayarlar/konum', 'konum'],
      ['ayarlar/vakitler', 'ayar-vakitler'],
      ['ayarlar/bildirimler', 'bildirimler'],
      ['ayarlar/genel', 'genel'],
      ['ayarlar/veri', 'veri'],
    ]) {
      await page.goto(route);
      await page.waitForTimeout(400);
      await check(name);
    }
    // EPIC 11 (NK-084): the abdest window and the kerahat tooltip.
    await page.goto('./');
    await page.getByRole('button', { name: 'Abdest rehberi' }).click();
    await page.waitForTimeout(400);
    await check('abdest');
    await page.getByRole('button', { name: 'Kapat' }).click();
    await page.clock.setFixedTime(KERAHAT_NOW);
    await page.reload();
    await page.getByTestId('kerahat-badge').click();
    await page.waitForTimeout(300);
    await check('kerahat');
  });
});
