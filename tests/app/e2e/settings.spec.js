// Settings screen (product spec settings.md, "Settings screen"; UX "Settings screen"
// and "Menu item"): Settings… is the last item but one of the More menu and opens the screen at
// #/settings as a new history entry; the back button, the heading "Settings" and the
// Data section; no tab bar and no More button. The back button, Escape and Back lead to
// the screen it was opened from, with its search text and scroll position kept.

import { test, expect } from '@playwright/test';

const hash = (page) => page.evaluate(() => location.hash);
const entryIndex = (page) => page.evaluate(() => history.state?.index);
const heading = (page) => page.getByRole('heading', { name: 'Settings', level: 1 });
const songsHeading = (page) => page.getByRole('heading', { name: 'Songs', exact: true });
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
  await page.keyboard.press('ArrowUp'); // Settings… is the item before About Setlist
  await expect(page.getByRole('menuitem', { name: 'Settings…' })).toBeFocused();
  const scroll = await page.evaluate(() => window.scrollY);
  await page.keyboard.press('Enter');
  await expect(heading(page)).toBeVisible();
  return scroll;
}

// Rules (Settings screen; UX): Settings… is the last item but one of the More menu; it opens
// the screen at #/settings as a new history entry: the back button, the heading, the
// Data section heading; no tab bar, no More button. The back button, Escape and the
// browser's Back lead to the screen it was opened from, one entry back, with its search
// text and scroll position as they were. (The other screens' menus and where a screen
// closes to: tests/app/unit/routes.test.js.)
test('Settings… on the Songs screen opens the Settings screen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 400 });
  await page.goto('./');
  await expect(songsHeading(page)).toBeVisible();
  await search(page).fill('a');
  await expect(page.locator('.song-row').first()).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 120));
  const index = await entryIndex(page);

  const closers = [
    () => backButton(page).click(),
    () => page.keyboard.press('Escape'),
    () => page.goBack(),
  ];
  for (const [n, close] of closers.entries()) {
    const scroll = await openSettings(page); // Settings… is before About Setlist
    expect(scroll).toBeGreaterThan(0);
    if (n === 0) {
      await test.step('the screen has its back button and the Data section, and no tab bar or More button', async () => {
        expect(await hash(page)).toBe('#/settings');
        expect(await entryIndex(page)).toBe(index + 1);
        await expect(backButton(page)).toBeVisible();
        await expect(page.getByRole('heading', { name: 'Data', level: 2 })).toBeVisible();
        await expect(page.locator('.tab-bar')).toHaveCount(0);
        await expect(page.getByRole('button', { name: 'More' })).toHaveCount(0);
        await expect(page.locator('dialog[open]')).toHaveCount(0);
      });
    }
    await close();
    await expect(songsHeading(page)).toBeVisible();
    expect(await hash(page)).toBe('');
    expect(await entryIndex(page)).toBe(index);
    await expect(search(page)).toHaveValue('a');
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(scroll);
  }
});
