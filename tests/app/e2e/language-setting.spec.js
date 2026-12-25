// The Language setting (product spec languages.md, "Choosing the language"): the browser's
// language from the first picture, a choice that changes the open screen in its place and
// the screen Back returns to, kept after a reload; no section while only English is offered.
// The rules of Automatic and of a stored value: unit/language-setting.test.js. While a sync
// runs the choice is disabled: sync.spec.js.

import { test, expect } from '@playwright/test';
import { offerSlovak } from '../offer-slovak.js';
import { expectNear } from '../pixels.js';

test.use({ locale: 'sk-SK', serviceWorkers: 'block' });

const heading = (page, name) => page.getByRole('heading', { name, level: 1 });
const pageLanguage = (page) => page.evaluate(() => document.documentElement.lang);

test('the app starts in the browser\'s language and a choice changes it at once', async ({ page }) => {
  await test.step('only English offered: the app is in English, without the section', async () => {
    await page.goto('./#/settings');
    await expect(heading(page, 'Settings')).toBeVisible();
    await expect(page.locator('#settings-language')).toHaveCount(0);
    expect(await pageLanguage(page)).toBe('en');
  });

  await offerSlovak(page);
  // Every text the app draws first, in the order it is drawn.
  await page.addInitScript(() => {
    window.headings = [];
    new MutationObserver(() => {
      const text = document.querySelector('h1')?.textContent;
      if (text && window.headings.at(-1) !== text) window.headings.push(text);
    }).observe(document, { childList: true, subtree: true });
  });

  await test.step('Automatic: the first picture with a text is in the browser\'s language', async () => {
    await page.goto('./');
    await page.reload();
    await expect(heading(page, 'Piesne')).toBeVisible();
    expect(await page.evaluate(() => window.headings)).toEqual(['Piesne']);
    expect(await pageLanguage(page)).toBe('sk');
  });

  const row = page.locator('#language-row');
  await test.step('a choice changes the screen in its place', async () => {
    await page.setViewportSize({ width: 390, height: 500 });
    await page.getByRole('button', { name: 'Ďalšie možnosti' }).click();
    await page.getByRole('menuitem', { name: 'Nastavenia' }).click();
    await expect(page.getByRole('heading', { level: 2 }).first()).toHaveText('Jazyk');
    await expect(row).toHaveAccessibleName('Jazyk Automatický (Slovenčina)');
    await page.evaluate(() => window.scrollTo(0, 60));
    await row.click();
    const scroll = await page.evaluate(() => window.scrollY);
    expect(scroll).toBeGreaterThan(0);
    await page.getByRole('dialog', { name: 'Jazyk' }).getByRole('button', { name: 'English' }).click();
    await expect(heading(page, 'Settings')).toBeVisible();
    await expect(row).toHaveAccessibleName('Language English');
    await expect(row).toBeFocused();
    expectNear(await page.evaluate(() => window.scrollY), scroll, 'the scroll position');
    expect(await pageLanguage(page)).toBe('en');
    await expect(page.locator('#settings-sync button')).toHaveText('Connect Google Drive');
  });

  await test.step('the settings work after the change, and Back shows the new language', async () => {
    await page.locator('#settings-theme input[value="dark"]').check();
    expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe('dark');
    await page.getByRole('button', { name: 'Back', exact: true }).click();
    await expect(heading(page, 'Songs')).toBeVisible();
  });

  await test.step('the choice is kept after a reload', async () => {
    await page.reload();
    await expect(heading(page, 'Songs')).toBeVisible();
    expect(await page.evaluate(() => window.headings)).toEqual(['Songs']);
  });
});
