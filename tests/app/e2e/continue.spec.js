// Continue (product spec play-mode.md, "Continue"; setlists.md, Setlist): play mode
// remembers the song a setlist was left at; the Setlist screen then shows the Continue
// pill and marks that song's row, scrolled into view. Not for the first or the last song,
// not after 12 hours, and not when the song is gone.

import { test, expect } from '@playwright/test';

const SAMPLE = 'sample-setlist';
const IDS = ['sample-amazing-grace', 'sample-greensleeves', 'sample-house-of-the-rising-sun', 'sample-when-the-saints'];
const KEY = 'setlist.resume';

const firstPill = (page) => page.locator('.setlist-actions .pill-button').first();
const marked = (page) => page.locator('.song-row--continue');
const playTitle = (page) => page.locator('.song-header h1');

async function openSample(page) {
  await page.goto('./#/setlists');
  await page.locator('.setlist-row', { hasText: 'Sample setlist' }).click();
  await expect(page.getByRole('heading', { name: 'Sample setlist' })).toBeVisible();
}
const closePlay = async (page) => {
  await page.getByRole('button', { name: 'Close' }).click();
  await expect(page.getByRole('heading', { name: 'Sample setlist' })).toBeVisible();
};
const stored = (page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null'), KEY);

// Rules: leaving play mode on the third song gives Continue to that song, its row is
// marked (and only it), and the pill starts play mode there.
test('Continue leads back to the song play mode was left at', async ({ page }) => {
  await openSample(page);
  await expect(firstPill(page)).toHaveText('Play');
  await expect(marked(page)).toHaveCount(0);

  await page.locator('.song-row').first().click();
  await page.getByRole('button', { name: 'Next song' }).click();
  await page.getByRole('button', { name: 'Next song' }).click();
  await expect(playTitle(page)).toHaveText('House of the Rising Sun');
  await closePlay(page);

  await expect(firstPill(page)).toHaveText('Continue');
  await expect(marked(page)).toHaveCount(1);
  await expect(marked(page)).toContainText('House of the Rising Sun');
  await expect(marked(page)).toHaveAttribute('aria-current', 'true');
  await expect(marked(page)).toBeInViewport();
  expect(await stored(page)).toMatchObject([{ setlistId: SAMPLE, songId: IDS[2] }]);

  await firstPill(page).click();
  await expect(playTitle(page)).toHaveText('House of the Rising Sun');
  expect(await page.evaluate(() => location.hash)).toBe(`#/play/setlist/${SAMPLE}/${IDS[2]}`);
});

// Rule: the place also survives the app being closed and opened again (a reload here),
// and a tap on a row still plays from that song and moves the place there.
test('the place survives a reload; a row plays from its song', async ({ page }) => {
  await page.goto(`./#/play/setlist/${SAMPLE}/${IDS[1]}`);
  await expect(playTitle(page)).toHaveText('Greensleeves');
  await page.goto(`./#/setlist/${SAMPLE}`);
  await page.reload();
  await expect(firstPill(page)).toHaveText('Continue');
  await expect(marked(page)).toContainText('Greensleeves');

  await page.locator('.song-row', { hasText: 'Amazing Grace' }).click();
  await expect(playTitle(page)).toHaveText('Amazing Grace');
  await closePlay(page);
  // The first song: Continue would do what Play does.
  await expect(firstPill(page)).toHaveText('Play');
  await expect(marked(page)).toHaveCount(0);
});

// Rule: leaving play mode on the last song (×, Back, Escape) gives Play: the setlist was
// played to its end.
for (const [name, close] of [
  ['the close button', (page) => page.getByRole('button', { name: 'Close' }).click()],
  ['Back', (page) => page.goBack()],
  ['Escape', (page) => page.keyboard.press('Escape')],
]) {
  test(`leaving on the last song with ${name} gives Play`, async ({ page }) => {
    await openSample(page);
    await page.locator('.song-row').nth(3).click();
    await expect(playTitle(page)).toHaveText('When the Saints Go Marching In');
    expect(await stored(page)).toMatchObject([{ songId: IDS[3] }]);
    await close(page);
    await expect(page.getByRole('heading', { name: 'Sample setlist' })).toBeVisible();
    await expect(firstPill(page)).toHaveText('Play');
    await expect(marked(page)).toHaveCount(0);
  });
}

// Rule: a place older than 12 hours is forgotten; one younger still counts. Another
// setlist's place does not matter.
test('a place expires after 12 hours', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  const set = (at) => page.evaluate(([key, value]) => localStorage.setItem(key, JSON.stringify(value)), [KEY, [
    { setlistId: 'other', songId: IDS[2], at: Date.now() },
    { setlistId: SAMPLE, songId: IDS[2], at },
  ]]);
  await set(Date.now() - 12 * 3600 * 1000 + 60 * 1000);
  await page.goto(`./#/setlist/${SAMPLE}`);
  await page.reload();
  await expect(firstPill(page)).toHaveText('Continue');

  await set(Date.now() - 12 * 3600 * 1000 - 1000);
  await page.reload();
  await expect(firstPill(page)).toHaveText('Play');
  await expect(marked(page)).toHaveCount(0);
});

// Rules: a damaged stored value gives Play and no error; a place whose song is no longer
// in the setlist gives Play.
test('a damaged place or a missing song gives Play', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  await page.evaluate((key) => localStorage.setItem(key, '{broken'), KEY);
  await page.goto(`./#/setlist/${SAMPLE}`);
  await page.reload();
  await expect(firstPill(page)).toHaveText('Play');

  await page.evaluate(([key, id]) => localStorage.setItem(key, JSON.stringify([{ setlistId: 'sample-setlist', songId: 'gone', at: Date.now() }])), [KEY, SAMPLE]);
  await page.reload();
  await expect(firstPill(page)).toHaveText('Play');
  await expect(marked(page)).toHaveCount(0);
});
