// Continue (product spec play-mode.md, "Continue"; setlists.md, Setlist): play mode
// remembers the song a setlist was left at; the Setlist screen then shows the Continue
// pill and marks that song's row, scrolled into view, and the setlist's Play button on
// the Setlists screen (T-152) leads there too. Not for the first or the last song,
// not after 12 hours, and not when the song is gone: those rules are unit-tested
// (resume.test.js, resume-repository.test.js).

import { test, expect } from '@playwright/test';

const SAMPLE = 'sample-setlist';
const IDS = ['sample-amazing-grace', 'sample-greensleeves', 'sample-house-of-the-rising-sun'];
const KEY = 'setlist.resume';

const firstPill = (page) => page.locator('.setlist-bar__play');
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
// marked (and only it), and the pill starts play mode there. The place survives the app
// being closed and opened again (a reload here), and a tap on a row still plays from
// that song and moves the place there — the first song gives Play again.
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
  await closePlay(page);

  await test.step('the Play button of the Setlists screen continues too (T-152)', async () => {
    await page.goto('./#/setlists');
    await page.getByRole('link', { name: 'Continue Sample setlist' }).click();
    await expect(playTitle(page)).toHaveText('House of the Rising Sun');
    expect(await page.evaluate(() => location.hash)).toBe(`#/play/setlist/${SAMPLE}/${IDS[2]}`);
    await page.goBack();
    await expect(page.getByRole('heading', { name: 'Setlists' })).toBeVisible();
    await page.locator('.setlist-row', { hasText: 'Sample setlist' }).click();
  });

  await test.step('the place survives a reload; a row plays from its song', async () => {
    await page.reload();
    await expect(firstPill(page)).toHaveText('Continue');
    await expect(marked(page)).toContainText('House of the Rising Sun');

    await page.locator('.song-row', { hasText: 'Amazing Grace' }).click();
    await expect(playTitle(page)).toHaveText('Amazing Grace');
    await closePlay(page);
    // The first song: Continue would do what Play does.
    await expect(firstPill(page)).toHaveText('Play');
    await expect(marked(page)).toHaveCount(0);
    await page.goto('./#/setlists');
    await page.getByRole('link', { name: 'Play Sample setlist' }).click();
    await expect(playTitle(page)).toHaveText('Amazing Grace');
  });
});
