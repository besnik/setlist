// Export songs (product spec import-export.md: Export songs, File names; "Export songs
// screen"): Export songs in the More menu opens the screen as a new history entry; the
// heading, the count, all songs unchecked, Export disabled; the search (a checked song
// filtered out stays checked); Export downloads one file with the checked songs in the
// Songs screen's order and no setlists, and closes the screen. The empty states: a unit
// test; closing a selection screen: song-picker; sharing a file: backup.

import { readFile } from 'node:fs/promises';
import { test, expect } from '@playwright/test';
import { inStore } from '../stored.js';

const hash = (page) => page.evaluate(() => location.hash);
const entryIndex = (page) => page.evaluate(() => history.state?.index);
const heading = (page) => page.getByRole('heading', { name: 'Export songs' });
const count = (page) => page.locator('.export-header__count');
const exportButton = (page) => page.getByRole('button', { name: 'Export', exact: true });
const cancel = (page) => page.getByRole('button', { name: 'Cancel' });
const search = (page) => page.getByRole('searchbox', { name: 'Search songs' });
const rows = (page) => page.locator('.checkbox-row');
const rowOf = (page, title) => rows(page).filter({ has: page.locator('.song-row__title', { hasText: title }) });
const today = (page) => page.evaluate(() => {
  const now = new Date();
  return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
});

// Taps Export and returns the downloaded file's name and parsed content.
async function downloadExport(page) {
  const downloading = page.waitForEvent('download');
  await exportButton(page).click();
  const download = await downloading;
  return { name: download.suggestedFilename(), file: JSON.parse(await readFile(await download.path(), 'utf8')) };
}

// A browser that cannot share files (WebKit in CI emulates an iPhone): the export is a download.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    delete Navigator.prototype.share;
    delete Navigator.prototype.canShare;
  });
});

// Rules (The More menu; Export songs; UX): the item opens the screen at #/export as a
// new history entry; the heading, "0 selected", an empty search field, all songs
// sorted as on the Songs screen and none checked, in the card list's rows (T-160);
// Cancel and a disabled Export in the bar at the bottom of the window; no tab bar, no back button. Checking a song counts
// it and enables Export; unchecking the last disables it again. Rules (Export songs;
// File names): the search filters the rows and a checked song filtered out stays
// checked; Export downloads setlist-songs-<date>.json with the checked songs in the
// order of the Songs screen (not the order they were checked) and no setlists, then
// the Songs screen shows again; nothing changes.
test('Export downloads the checked songs and closes the screen', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('.song-row__title')).toHaveCount(11);
  const titles = await page.locator('.song-row__title').allTextContents();
  const index = await entryIndex(page);
  const storedBefore = await inStore(page, 'songs', 'getAll');

  await test.step('Export songs opens the screen with all songs unchecked', async () => {
    await page.getByRole('button', { name: 'More' }).click();
    await page.getByRole('menuitem', { name: 'Export songs' }).click();
    await expect(heading(page)).toBeVisible();
    expect(await hash(page)).toBe('#/export');
    expect(await entryIndex(page)).toBe(index + 1);
    await expect(count(page)).toHaveText('0 selected');
    await expect(search(page)).toHaveValue('');
    await expect(rows(page).locator('.song-row__title')).toHaveText(titles);
    await expect(rows(page).getByRole('checkbox', { checked: true })).toHaveCount(0);
    await expect(page.locator('.tab-bar')).toHaveCount(0);
    await expect(page.locator('.back-button')).toHaveCount(0);
    await expect(exportButton(page)).toBeDisabled();
    for (const button of [cancel(page), exportButton(page)]) await expect(button).toBeInViewport({ ratio: 1 });
    // The card list (T-160): each row at least --row-height (90 px, 86 px with a mouse).
    const mouse = await page.evaluate(() => matchMedia('(hover: hover) and (pointer: fine)').matches);
    expect((await rows(page).first().boundingBox()).height).toBeGreaterThanOrEqual(mouse ? 86 : 90);
  });

  await test.step('checking and unchecking a song', async () => {
    await rowOf(page, 'Tichá noc').click();
    await expect(count(page)).toHaveText('1 selected');
    await expect(exportButton(page)).toBeEnabled();
    await rowOf(page, 'Tichá noc').click();
    await expect(count(page)).toHaveText('0 selected');
    await expect(exportButton(page)).toBeDisabled();
  });

  await test.step('the search keeps a checked song', async () => {
    await rowOf(page, 'Tichá noc').click();
    await search(page).fill('amazing');
    await expect(rows(page)).toHaveCount(1);
    await rowOf(page, 'Amazing Grace').click();
    await search(page).fill('zzz');
    await expect(page.locator('.empty-state')).toHaveText('No songs found.');
    await search(page).fill('');
    await expect(rowOf(page, 'Tichá noc').getByRole('checkbox')).toBeChecked();
    await expect(count(page)).toHaveText('2 selected');
  });

  const { name, file } = await downloadExport(page);
  expect(name).toBe(`setlist-songs-${await today(page)}.json`);
  expect(file).toMatchObject({ app: 'setlist', jsonVersion: 1, setlists: [] });
  expect(file.songs.map((song) => song.title)).toEqual(['Amazing Grace', 'Tichá noc']);
  expect(file.songs[0]).toEqual(storedBefore.find((song) => song.id === 'sample-amazing-grace'));

  await expect(page.getByRole('heading', { name: 'Songs', exact: true })).toBeVisible();
  expect(await entryIndex(page)).toBe(index);
  expect(await inStore(page, 'songs', 'getAll')).toEqual(storedBefore);
});
