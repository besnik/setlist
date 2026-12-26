// Setlist screen (product spec setlists.md: Setlist; UX "Setlist screen"): a row of the
// Setlists screen opens the setlist; the songs in order with their positions; the back
// button; tapping the empty state opens Choose songs; the Play pill starts play mode and
// × closes it back to the setlist. The empty state, the name as text and the missing Play
// pill are unit tests (setlist-view.test.js); closing play mode and its scroll
// position: play-setlist.spec.js; storage and the update notice: setlist-storage.spec.js and
// update-notice.spec.js.

import { test, expect } from '@playwright/test';
import { inStore } from '../stored.js';

const times = { createdAt: '2026-11-01T09:00:00.000Z', updatedAt: '2026-11-01T09:00:00.000Z' };
const SAMPLE = 'sample-setlist';

const hash = (page) => page.evaluate(() => location.hash);
const historyLength = (page) => page.evaluate(() => history.length);
const backButton = (page) => page.getByRole('button', { name: 'Back to setlists' });
const playTitle = (page) => page.locator('.song-header h1');
const setlistsHeading = (page) => page.getByRole('heading', { name: 'Setlists' });
const songRows = (page) => page.locator('.song-row');
// Each row as [position, title, artist, key].
const rowTexts = (page) => songRows(page).evaluateAll((rows) => rows.map((row) => [
  row.querySelector('.song-row__position').textContent,
  row.querySelector('.song-row__title').textContent,
  row.querySelector('.song-row__artist').textContent,
  row.querySelector('.key-chip')?.textContent ?? '',
]));

// Opens the app once so the database exists (with the samples), then puts these setlists in.
async function withSetlists(page, setlists) {
  await page.goto('./');
  await expect(page.getByText('11 songs')).toBeVisible();
  await inStore(page, 'setlists', 'put', setlists);
}

// Opens the sample setlist from the Setlists screen.
async function openSample(page) {
  await page.goto('./#/setlists');
  await page.locator('.setlist-row', { hasText: 'Sample setlist' }).click();
  await expect(page.getByRole('heading', { name: 'Sample setlist' })).toBeVisible();
}

// Rules (Setlists screen, Content): a row opens the setlist at its address; the name
// is the heading with the count below it; the songs in order with position, title,
// artist and key chip; a song that does not exist is left out of the list and the count.
test('a row opens the setlist with its songs in order', async ({ page }) => {
  await openSample(page);
  expect(await hash(page)).toBe(`#/setlist/${SAMPLE}`);
  await expect(page.getByText('5 songs')).toBeVisible();
  expect(await rowTexts(page)).toEqual([
    ['1', 'Amazing Grace', 'Traditional', 'G'],
    ['2', 'Greensleeves', 'Traditional', 'Em'],
    ['3', 'House of the Rising Sun', 'Traditional', 'Am'],
    ['4', 'When the Saints Go Marching In', 'Traditional', 'C'],
    ['5', 'A od Prešova', 'Traditional', 'G'],
  ]);

  await inStore(page, 'setlists', 'put', [{
    id: 'gig', name: 'Gig', songIds: ['sample-when-the-saints', 'no-such-song', 'sample-amazing-grace'], ...times,
  }]);
  await page.goto('./#/setlist/gig');
  await expect(page.getByText('2 songs')).toBeVisible();
  expect((await rowTexts(page)).map(([position, title]) => [position, title])).toEqual([['1', 'When the Saints Go Marching In'], ['2', 'Amazing Grace']]);

  // Rule (Open and close): opened from the Setlists screen, the back button shows it,
  // going back in the history (the setlist's entry is not kept twice).
  await test.step('the back button returns to the Setlists screen', async () => {
    await page.goto('./#/setlists');
    await expect(setlistsHeading(page)).toBeVisible();
    const length = await historyLength(page);
    await page.locator('.setlist-row', { hasText: 'Sample setlist' }).click();
    await expect(page.getByRole('heading', { name: 'Sample setlist' })).toBeVisible();
    expect(await historyLength(page)).toBe(length + 1);
    await backButton(page).click();
    await expect(setlistsHeading(page)).toBeVisible();
    expect(await hash(page)).toBe('#/setlists');
    await page.goForward(); // the setlist is still the next entry
    await expect(page.getByRole('heading', { name: 'Sample setlist' })).toBeVisible();
  });
});

// UX (T-152): the key sits in its tinted chip, each row is at least 90 px high (86 px with a
// mouse or touchpad, T-156), and on a
// 320 px phone a three-digit position stays in its column, clear of the card's edge and
// of the title (a setlist holds up to 500 songs).
test('the rows keep the key chip and room for a three-digit position', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('./');
  await expect(page.getByText('11 songs')).toBeVisible();
  const songs = Array.from({ length: 100 }, (_, i) => ({
    id: `many-${i + 1}`, title: `Song number ${i + 1}`, artist: 'Band', key: 'Am', format: 'plain', notation: 'international', text: 'Am', ...times,
  }));
  await inStore(page, 'songs', 'put', songs);
  await inStore(page, 'setlists', 'put', [{ id: 'long', name: 'Long', songIds: songs.map((song) => song.id), ...times }]);
  await page.goto('./#/setlist/long');
  await expect(page.getByRole('heading', { name: 'Long', exact: true })).toBeVisible(); // not the rows of the Songs screen
  await page.evaluate(() => document.fonts.ready);

  const first = songRows(page).first();
  expect(await first.locator('.key-chip').evaluate((el) => getComputedStyle(el).backgroundColor)).not.toBe('rgba(0, 0, 0, 0)');
  const mouse = await page.evaluate(() => matchMedia('(hover: hover) and (pointer: fine)').matches);
  expect((await first.boundingBox()).height).toBeGreaterThanOrEqual(mouse ? 86 : 90);

  const last = songRows(page).last();
  await last.scrollIntoViewIfNeeded();
  const box = await last.evaluate((row) => {
    const position = row.querySelector('.song-row__position');
    const range = document.createRange();
    range.selectNodeContents(position);
    const digits = range.getBoundingClientRect();
    return { row: row.getBoundingClientRect().left, left: digits.left, right: digits.right, title: row.querySelector('.song-row__title').getBoundingClientRect().left, text: position.textContent };
  });
  expect(box.text).toBe('100');
  expect(box.left - box.row).toBeGreaterThanOrEqual(19); // the row's 20 px padding, not overflowed into it
  expect(box.title - box.right).toBeGreaterThanOrEqual(11); // the 12 px gap to the title
});

// Rule (Content; T-152): the empty state's Add songs opens Choose songs; an empty
// setlist has no bar with Play.
test('the empty state\'s Add songs opens Choose songs', async ({ page }) => {
  await withSetlists(page, [{ id: 'empty', name: 'Tap me', songIds: [], ...times }]);
  await page.goto('./#/setlist/empty');
  await expect(page.locator('.empty-state__title')).toHaveText('No songs yet');
  await expect(page.locator('.setlist-bar')).toHaveCount(0);
  await page.locator('.empty-state').getByRole('link', { name: 'Add songs' }).click();
  await expect(page).toHaveURL(/#\/setlist\/empty\/add$/);
});

// Rules (Start; Content; T-152): the bar fixed at the bottom holds Add songs (plain
// outline) and Play (accent, on the right); Play starts play mode at the setlist's first
// song as a new history entry. (An empty setlist has no Play pill: setlist-view.test.js.)
test('the Play pill starts play mode at the first song', async ({ page }) => {
  await openSample(page);
  const pills = page.locator('.setlist-bar .pill-button');
  expect(await pills.evaluateAll((all) => all.map((pill) => [pill.textContent.trim(), pill.classList.contains('pill-button--accent')])))
    .toEqual([['Add songs', false], ['Play', true]]);
  await expect(pills.last()).toBeInViewport({ ratio: 1 });
  expect(await pills.last().evaluate((el) => getComputedStyle(el.closest('.action-bar')).position)).toBe('fixed');
  const length = await historyLength(page);

  await page.getByRole('link', { name: 'Play' }).click();
  await expect(playTitle(page)).toHaveText('Amazing Grace');
  expect(await hash(page)).toBe('#/play/setlist/sample-setlist/sample-amazing-grace');
  expect(await historyLength(page)).toBe(length + 1);
  await page.getByRole('button', { name: 'Close' }).click();
  await expect(page.getByRole('heading', { name: 'Sample setlist' })).toBeVisible();
});
