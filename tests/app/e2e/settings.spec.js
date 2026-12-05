// Settings screen (product spec settings.md, "Settings screen"; UX "Settings screen"
// and "Menu item"): Settings… is the last item of the More menu on the Songs and the
// Setlists screen and opens the screen at #/settings as a new history entry; the back
// button, the heading "Settings" and the Data section; no tab bar and no More button.
// The back button, Escape and Back lead to the screen it was opened from, with its
// search text and scroll position kept; opened by its address (a reload), the back
// button shows the Songs screen in place of the address; the layout on a 320 px phone.

import { test, expect } from '@playwright/test';

const hash = (page) => page.evaluate(() => location.hash);
const entryIndex = (page) => page.evaluate(() => history.state?.index);
const historyLength = (page) => page.evaluate(() => history.length);
const heading = (page) => page.getByRole('heading', { name: 'Settings', level: 1 });
const songsHeading = (page) => page.getByRole('heading', { name: 'Songs', exact: true });
const setlistsHeading = (page) => page.getByRole('heading', { name: 'Setlists', exact: true });
const backButton = (page) => page.getByRole('button', { name: 'Back', exact: true });
const search = (page) => page.getByRole('searchbox', { name: 'Search songs' });

// Opens Settings… from the More menu of the shown list screen with the keys (a click
// would scroll the More button into view); resolves the list screen's scroll position
// when it was left.
async function openSettings(page) {
  await page.getByRole('button', { name: 'More' }).evaluate((button) => button.focus({ preventScroll: true }));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menu', { name: 'More' })).toBeVisible();
  await page.keyboard.press('End');
  await expect(page.getByRole('menuitem', { name: 'Settings…' })).toBeFocused();
  const scroll = await page.evaluate(() => window.scrollY);
  await page.keyboard.press('Enter');
  await expect(heading(page)).toBeVisible();
  return scroll;
}

// Rules (Settings screen; UX): Settings… is the last item of both menus; it opens the
// screen at #/settings as a new history entry: the back button, the heading, the Data
// section heading; no tab bar, no More button. The back button leads to the screen it
// was opened from, one entry back.
for (const [screen, address, listHeading, listHash] of [
  ['Songs', './', songsHeading, ''],
  ['Setlists', './#/setlists', setlistsHeading, '#/setlists'],
]) {
  test(`Settings… on the ${screen} screen opens the Settings screen`, async ({ page }) => {
    await page.goto(address);
    await expect(listHeading(page)).toBeVisible();
    const index = await entryIndex(page);

    await page.getByRole('button', { name: 'More' }).click();
    await expect(page.getByRole('menuitem').last()).toHaveText('Settings…');
    await page.getByRole('menuitem', { name: 'Settings…' }).click();
    await expect(heading(page)).toBeVisible();
    expect(await hash(page)).toBe('#/settings');
    expect(await entryIndex(page)).toBe(index + 1);
    await expect(backButton(page)).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Data', level: 2 })).toBeVisible();
    await expect(page.locator('.tab-bar')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'More' })).toHaveCount(0);
    await expect(page.locator('dialog[open]')).toHaveCount(0);

    await backButton(page).click();
    await expect(listHeading(page)).toBeVisible();
    expect(await hash(page)).toBe(listHash);
    expect(await entryIndex(page)).toBe(index);
  });
}

// Rule (Settings screen): the back button, Escape and the browser's Back lead to the
// screen it was opened from, with its search text and scroll position as they were.
test('the back button, Escape and Back keep the search text and scroll position', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 400 });
  await page.goto('./');
  await search(page).fill('a');
  await expect(page.locator('.song-row').first()).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 120));

  for (const close of [
    () => backButton(page).click(),
    () => page.keyboard.press('Escape'),
    () => page.goBack(),
  ]) {
    const scroll = await openSettings(page);
    expect(scroll).toBeGreaterThan(0);
    await close();
    await expect(songsHeading(page)).toBeVisible();
    expect(await hash(page)).toBe('');
    await expect(search(page)).toHaveValue('a');
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(scroll);
  }

  // The same from the Setlists screen.
  await page.goto('./#/setlists');
  await expect(setlistsHeading(page)).toBeVisible();
  await openSettings(page);
  await page.keyboard.press('Escape');
  await expect(setlistsHeading(page)).toBeVisible();
  expect(await hash(page)).toBe('#/setlists');
});

// Rule (Settings screen): opened or reloaded by its address, the Settings screen shows;
// its back button and Escape show the Songs screen in place of the address, so the app
// never leaves to the previous website.
test('a reload of #/settings shows the screen; the back button then shows the Songs screen', async ({ page }) => {
  await page.goto('./#/settings');
  await expect(heading(page)).toBeVisible();
  await page.reload();
  await expect(heading(page)).toBeVisible();
  const entries = await historyLength(page);
  await backButton(page).click();
  await expect(songsHeading(page)).toBeVisible();
  expect(await hash(page)).toBe('#/');
  expect(await historyLength(page)).toBe(entries);

  await page.goto('about:blank');
  await page.goto('./#/settings');
  await expect(heading(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(songsHeading(page)).toBeVisible();
  expect(await hash(page)).toBe('#/');
});

// Design (Self-check): on a 320 px phone the page does not scroll sideways; the back
// button is 44 × 44 px; the More menu with Settings… stays inside the window.
test('the screen fits a 320 px phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('./');
  await page.getByRole('button', { name: 'More' }).click();
  const item = page.getByRole('menuitem', { name: 'Settings…' });
  const box = await item.boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(320);
  await item.click();
  await expect(heading(page)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  const back = await backButton(page).boundingBox();
  expect(Math.round(back.width)).toBe(44);
  expect(Math.round(back.height)).toBe(44);
});
