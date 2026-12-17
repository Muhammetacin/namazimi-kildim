import { expect, test, type Page } from '@playwright/test';

// QA (PR 148): Mazeret modu on, off and on again in the browser, and the
// state after a reload.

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

const toggle = (page: Page) =>
  page.getByRole('switch', { name: 'Mazeret modu' }).locator('visible=true');
const openButton = (page: Page) =>
  page.getByTestId('excuse-open').locator('visible=true');

test('excuse mode can be turned on, off and on again; off survives reload', async ({
  page,
}) => {
  await finishOnboarding(page);
  await page.goto('takip');
  await expect(visible(page, 'Namaz Takibi')).toBeVisible();

  await openButton(page).click();
  await expect(toggle(page)).toHaveAttribute('aria-checked', 'false');
  await toggle(page).click();
  await expect(toggle(page)).toHaveAttribute('aria-checked', 'true');
  await expect(visible(page, 'Ne kadar?')).toBeHidden();

  // Bug 3.11.1: stayed on.
  await toggle(page).click();
  await expect(toggle(page)).toHaveAttribute('aria-checked', 'false');
  await expect(visible(page, 'Ne kadar?')).toBeVisible();
  await page.getByTestId('excuse-close').locator('visible=true').click();
  await expect(openButton(page)).toHaveAttribute('aria-label', 'Mazeret modu');

  await page.reload();
  await openButton(page).click();
  await expect(toggle(page)).toHaveAttribute('aria-checked', 'false');
  await toggle(page).click();
  await expect(toggle(page)).toHaveAttribute('aria-checked', 'true');
  await page.getByTestId('excuse-close').locator('visible=true').click();
  await expect(openButton(page)).toHaveAttribute(
    'aria-label',
    'Mazeret modu açık',
  );
});
