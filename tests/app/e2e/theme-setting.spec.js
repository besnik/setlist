// Theme setting (product spec settings.md, "Theme (M101)"): the Theme section after Play
// mode with Automatic, Light and Dark; the whole app takes a choice at once and keeps it
// when the system setting changes; Automatic follows the system; the browser's bar
// (theme-color) follows the app; the very first picture already has the stored colors,
// read before the app's own code has run (theme-start.js), and the app still applies
// the choice when that script cannot run. The values, the repository and a stored value
// that is not valid: unit/theme-setting.test.js.

import { test, expect } from '@playwright/test';

const LIGHT_BG = 'rgb(243, 244, 246)'; // --color-bg #f3f4f6
const DARK_BG = 'rgb(14, 16, 19)'; // --color-bg #0e1013

const section = (page) => page.locator('#settings-theme');
const rows = (page) => section(page).locator('.radio-choice');
const radio = (page, value) => section(page).locator(`input[type="radio"][value="${value}"]`);
const stored = (page) => page.evaluate(() => localStorage.getItem('setlist.theme'));
const background = (page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
// The theme-color values that apply now (the media of each meta matches).
const barColors = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('meta[name="theme-color"]')]
      .filter((meta) => !meta.media || matchMedia(meta.media).matches)
      .map((meta) => meta.content),
  );

const CHOICES = [
  ['Automatic', 'Follows the system setting.'],
  ['Light', 'Light colors, also when the system is dark.'],
  ['Dark', 'Dark colors, also when the system is light.'],
];

// Rules: the section after Play mode with three values, Automatic chosen; a choice is
// saved and the whole app takes the colors at once, also the screen Back returns to;
// Light or Dark ignore the system setting; the browser's bar follows the app; kept
// after a reload; Automatic follows the system again.
test('a theme is applied at once, wins over the system and is kept after a reload', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('./');
  await page.getByRole('button', { name: 'More' }).click();
  await page.getByRole('menuitem', { name: 'Settings…' }).click();

  await test.step('the section shows the three values, Automatic chosen', async () => {
    await expect(page.getByRole('heading', { level: 2 })).toHaveText(['Chords', 'Play mode', 'Theme', 'Sync', 'Data']);
    await expect(section(page).locator('legend')).toHaveText('Theme');
    await expect(rows(page)).toHaveCount(3);
    for (const [index, [label, text]] of CHOICES.entries()) {
      await expect(rows(page).nth(index).locator('.settings-choice__label')).toHaveText(label);
      await expect(rows(page).nth(index).locator('.settings-option__text')).toHaveText(text);
    }
    await expect(radio(page, 'auto')).toBeChecked();
    expect(await stored(page)).toBeNull();
    expect(await background(page)).toBe(LIGHT_BG);
  });

  await test.step('Dark: at once, also when the system is light or changes', async () => {
    await page.getByText(CHOICES[2][1]).click(); // the text below the label chooses it too
    await expect(radio(page, 'dark')).toBeChecked();
    await expect.poll(() => background(page)).toBe(DARK_BG);
    await expect.poll(() => stored(page)).toBe('dark');
    expect(await barColors(page)).toEqual(['#0e1013']);
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.emulateMedia({ colorScheme: 'light' });
    expect(await background(page)).toBe(DARK_BG);
    expect(await barColors(page)).toEqual(['#0e1013']);
  });

  await test.step('the screen Back returns to has the colors, and so does a reload', async () => {
    await page.getByRole('button', { name: 'Back' }).click();
    await expect(page.getByRole('heading', { name: 'Songs', level: 1 })).toBeVisible();
    expect(await background(page)).toBe(DARK_BG);
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Songs', level: 1 })).toBeVisible();
    expect(await background(page)).toBe(DARK_BG);
    expect(await barColors(page)).toEqual(['#0e1013']);
  });

  await test.step('Light wins over a dark system', async () => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('./#/settings');
    await expect(radio(page, 'dark')).toBeChecked();
    await radio(page, 'light').click();
    await expect.poll(() => background(page)).toBe(LIGHT_BG);
    await expect.poll(() => stored(page)).toBe('light');
    expect(await barColors(page)).toEqual(['#f3f4f6']);
  });

  await test.step('Automatic follows the system again, and the bar with it', async () => {
    await radio(page, 'auto').click();
    await expect.poll(() => background(page)).toBe(DARK_BG);
    await expect.poll(() => stored(page)).toBe('auto');
    expect(await barColors(page)).toEqual(['#0e1013']);
    await page.emulateMedia({ colorScheme: 'light' });
    expect(await background(page)).toBe(LIGHT_BG);
    expect(await barColors(page)).toEqual(['#f3f4f6']);
  });
});

// Rules: a stored Light or Dark is on the very first picture, read before the app's own
// code has run (here it never runs); when the code of the first colors cannot run, the
// app still starts and applies the stored choice as soon as its own code runs. Only a
// real page load shows which script ran before the first picture.
test('the first picture has the stored colors before the app code runs', async ({ page }) => {
  await page.context().route('**/src/main.js', (route) => route.abort());
  await page.addInitScript(() => localStorage.setItem('setlist.theme', 'dark'));
  await page.emulateMedia({ colorScheme: 'light' });

  await test.step('Dark on a light system, without the app code', async () => {
    await page.goto('./');
    await expect(page.locator('#app')).toBeEmpty(); // the app's code did not run
    expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe('dark');
    expect(await background(page)).toBe(DARK_BG);
    expect(await barColors(page)).toEqual(['#0e1013']);
  });

  await test.step('without the start script the app still starts and applies the choice', async () => {
    await page.context().unroute('**/src/main.js');
    await page.context().route('**/theme-start.js', (route) => route.abort());
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Songs', level: 1 })).toBeVisible();
    expect(await background(page)).toBe(DARK_BG);
    expect(await barColors(page)).toEqual(['#0e1013']);
  });
});
