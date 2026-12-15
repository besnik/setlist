// Song view (product spec songs.md, "Song view (M003)": Open and close, Content, and
// the Song view screen UX): opening from the list and by address, closing with ×, and
// the Songs screen state kept on return. Back and Escape are the same mechanism
// (routes.test.js, unsaved-changes.spec.js); markup is in song-view.test.js.

import { test, expect } from '@playwright/test';
import { expectNear } from '../pixels.js';

const search = (page) => page.getByRole('searchbox', { name: 'Search songs' });
const closeButton = (page) => page.getByRole('button', { name: 'Close' });
const songsHeading = (page) => page.getByRole('heading', { name: 'Songs' });
const hash = (page) => page.evaluate(() => location.hash);

// Rules (Open and close, Content): a tap opens the song at its own address, scrolled
// to the top, with title, artist, key chip and the text as written; the address of a
// song shows its Song view, also after a reload; × returns to the Songs screen with
// the same search text, filtered list and scroll position.
test('tapping a row opens the Song view', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 300 });
  await page.goto('./');
  await page.getByRole('link', { name: /House of the Rising Sun/ }).click();

  await expect(page.getByRole('heading', { name: 'House of the Rising Sun' })).toBeVisible();
  expect(await hash(page)).toBe('#/song/sample-house-of-the-rising-sun');
  await expect(page.locator('.song-header__artist')).toHaveText('Traditional');
  await expect(page.locator('.song-header .key-chip')).toHaveText('Am') // the Transpose button (T-100);
  const sheet = page.locator('.song-sheet');
  // Spaces are kept, so a chord stays above its word.
  expect(await sheet.evaluate((el) => el.textContent.split('\n')[0])).toBe('   Am      C        D          F');
  expect(await sheet.evaluate((el) => getComputedStyle(el).fontFamily)).toContain('JetBrains Mono');
  // The web font loads asynchronously (font-display: swap), so wait for it rather
  // than read its state once: a slower CI runner may not have it yet (T-147).
  await expect
    .poll(() => page.evaluate(() => document.fonts.check('400 16px "JetBrains Mono"')))
    .toBe(true);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);

  await test.step('a song address opens the Song view directly and after a reload', async () => {
    await page.goto('./#/song/sample-greensleeves');
    await expect(page.getByRole('heading', { name: 'Greensleeves' })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Greensleeves' })).toBeVisible();
  });

  await test.step('closing keeps the search text and the scroll position', async () => {
    await page.goto('./');
    await search(page).fill('Traditional');
    // Scroll to the last row first: a click scrolls its target into view anyway.
    const row = page.locator('.song-row', { hasText: 'When the Saints' });
    await row.scrollIntoViewIfNeeded();
    const before = await page.evaluate(() => window.scrollY);
    expect(before).toBeGreaterThan(0);
    await row.click();
    await expect(closeButton(page)).toBeVisible();
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await closeButton(page).click();

    await expect(songsHeading(page)).toBeVisible();
    expect(await hash(page)).toBe('');
    await expect(search(page)).toHaveValue('Traditional');
    await expect(page.locator('.song-row')).toHaveCount(6);
    expectNear(await page.evaluate(() => window.scrollY), before, 'scroll position');
  });
});

// Rule (Open and close): opened directly by its address, × shows the Songs screen —
// the app does not go back to the previous website; an unknown song's address shows the Songs screen.
test('the close button after a direct address stays in the app', async ({ page, baseURL }) => {
  await page.goto('about:blank');
  await page.goto('./#/song/sample-amazing-grace');
  await closeButton(page).click();

  await expect(songsHeading(page)).toBeVisible();
  expect(new URL(page.url()).pathname).toBe(new URL(baseURL).pathname);
  expect(await hash(page)).toBe('');

  // The router follows routes.js missingTo (its table: routes.test.js).
  await test.step('the address of an unknown song shows the Songs screen', async () => {
    await page.goto('./#/song/no-such-song');
    await expect.poll(() => hash(page)).toBe('');
    await expect(songsHeading(page)).toBeVisible();
  });
});

// Rule (Song view screen, T-151): while the song's title is scrolled under the stage
// top bar, the bar shows it (from 480 px wide; a phone in portrait has no room); back
// at the top it is hidden again.
test('the stage top bar shows the title while the header is scrolled away', async ({ page }) => {
  await page.setViewportSize({ width: 740, height: 360 });
  await page.goto('./#/song/sample-house-of-the-rising-sun');
  const barTitle = page.locator('.stage-bar__title');
  await expect(page.getByRole('heading', { name: 'House of the Rising Sun' })).toBeVisible();
  await expect(barTitle).toBeHidden();

  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(barTitle).toBeVisible();
  await expect(barTitle).toHaveText('House of the Rising Sun');

  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(barTitle).toBeHidden();

  await page.setViewportSize({ width: 360, height: 300 });
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(page.locator('.stage-bar')).toHaveClass(/stage-bar--titled/);
  await expect(barTitle).toBeHidden();
});
