import { expect, test, type Page } from '@playwright/test';

/**
 * Every screen fits the window without scrolling (owner decision
 * 2026-11-30): phones in portrait from 320 × 568, tablets and laptops.
 * Phones in landscape get the "turn your phone" notice instead.
 * Chromium only: layout is the same in every engine, and this walks many
 * window sizes. FIT_SHOTS=dir saves a screenshot of every screen.
 */
const NOW = new Date('2026-11-29T12:00:00Z');

const SIZES: [number, number][] = [
  [320, 568],
  [360, 560],
  [375, 667],
  [390, 844],
  [430, 932],
  [768, 1024],
  [1024, 768],
  [1280, 720],
  [1366, 768],
  [1920, 1080],
];
/** Longest texts (German) and right-to-left (Arabic) on the extremes. */
const LANGUAGE_SIZES: [string, string, [number, number][]][] = [
  [
    'de',
    'Deutsch',
    [
      [320, 568],
      [360, 560],
      [1280, 720],
    ],
  ],
  [
    'ar',
    'العربية',
    [
      [320, 568],
      [360, 560],
      [1280, 720],
    ],
  ],
];

const visible = (page: Page, text: string | RegExp) =>
  page.getByText(text, { exact: true }).locator('visible=true').first();

/** Largest number of pixels any visible scroll container can scroll. */
const overflow = (page: Page) =>
  page.evaluate(() => {
    let worst = 0;
    for (const el of Array.from(document.querySelectorAll('*'))) {
      if (el.closest('[inert],[aria-hidden="true"]')) continue;
      const style = getComputedStyle(el);
      const scrolls =
        /(auto|scroll)/.test(style.overflowY) ||
        el === document.scrollingElement;
      if (!scrolls || el.clientHeight === 0) continue;
      worst = Math.max(worst, el.scrollHeight - el.clientHeight);
    }
    return worst;
  });

async function walk(page: Page, size: string, language: string) {
  const failures: string[] = [];
  const shots = process.env.FIT_SHOTS;
  const check = async (screen: string) => {
    await page.waitForTimeout(400);
    const px = await overflow(page);
    if (px > 1) failures.push(`${language} ${size} ${screen}: ${px}px`);
    if (shots)
      await page.screenshot({
        path: `${shots}/${language}-${size}-${screen.replace(/\W+/g, '_')}.png`,
      });
  };

  await page.clock.setFixedTime(NOW);
  await page.goto('./');
  await check('welcome');
  const [, name] = LANGUAGE_SIZES.find(([l]) => l === language) ?? [
    'tr',
    'Türkçe',
  ];
  await visible(page, name).click();
  await check('welcome-language');
  await page.getByRole('button').locator('visible=true').last().click();
  await check('location');
  await page.locator('input:visible').first().fill('San');
  await check('location-results');
  await page.getByRole('radio', { name: /^San/ }).first().click();
  await check('location-chosen');
  await page
    .getByRole('button', { disabled: false })
    .locator('visible=true')
    .last()
    .click();
  await check('notifications');
  // Finish onboarding with "Hazırım →" (not the skip link).
  await page
    .getByRole('button', { name: /[→←]/ })
    .locator('visible=true')
    .last()
    .click();
  await expect(page).toHaveURL(/namazimi-kildim\/?$/);

  for (const route of [
    '',
    'vakitler',
    'takip',
    'takip/2026-11-28',
    'ayarlar',
    'ayarlar/konum',
    'ayarlar/vakitler',
    'ayarlar/bildirimler',
    'ayarlar/genel',
    'ayarlar/veri',
  ]) {
    await page.goto(route || './');
    await check(route || 'saat');
    if (route === '') {
      // The abdest window (NK-080): full screen, also without scrolling.
      await page
        .getByRole('button', { name: /bdest|blu|وضّأ/ })
        .locator('visible=true')
        .first()
        .click();
      await check('abdest-window');
      await page.keyboard.press('Escape');
    }
    if (route === 'takip') {
      // Hafta / Ay / Yıl come before the tab bar's tabs.
      const tabs = page.getByRole('tab').locator('visible=true');
      await tabs.nth(0).click();
      await check('takip-week');
      await tabs.nth(2).click();
      await check('takip-year');
    }
    if (route === 'ayarlar/genel') {
      // The longest list dialog: all languages.
      await page.getByRole('button').locator('visible=true').nth(1).click();
      await check('language-dialog');
      await page.keyboard.press('Escape');
    }
  }
  return failures;
}

const RUNS: [string, number, number][] = [
  ...SIZES.map(([w, h]): [string, number, number] => ['tr', w, h]),
  ...LANGUAGE_SIZES.flatMap(([language, , sizes]) =>
    sizes.map(([w, h]): [string, number, number] => [language, w, h]),
  ),
];

for (const [language, width, height] of RUNS)
  test.describe(`${language} ${width}×${height}`, () => {
    test.skip(({ browserName }) => browserName !== 'chromium', 'layout only');
    test.use({ viewport: { width, height } });
    test('every screen fits the window', async ({ page }) => {
      test.setTimeout(180_000);
      const failures = await walk(page, `${width}x${height}`, language);
      expect(failures).toEqual([]);
    });
  });

test.describe('phone in landscape', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'layout only');
  test.use({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
  });
  test('asks to hold the phone upright; a laptop window does not', async ({
    page,
  }) => {
    await page.clock.setFixedTime(NOW);
    await page.goto('./');
    await expect(visible(page, 'Telefonunu dik tut')).toBeVisible();
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByText('Telefonunu dik tut')).toHaveCount(0);
  });
});
