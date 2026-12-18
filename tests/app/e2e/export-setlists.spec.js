// Export setlists (product spec import-export.md: Export setlists, File names; "Export
// setlists screen"): Export setlists in the More menu of the Setlists screen opens the
// screen as a new history entry; the heading, the count, all setlists unchecked with
// their song counts in the Setlists screen's order, Export disabled, no search; Export
// downloads one file with the checked setlists and their songs once each, leaves out a
// song that no longer exists, and closes the screen. The empty state: a unit test;
// closing a selection screen: song-picker; sharing a file: backup.

import { readFile } from 'node:fs/promises';
import { test, expect } from '@playwright/test';
import { inStore } from '../stored.js';

const hash = (page) => page.evaluate(() => location.hash);
const entryIndex = (page) => page.evaluate(() => history.state?.index);
const heading = (page) => page.getByRole('heading', { name: 'Export setlists' });
const setlistsHeading = (page) => page.getByRole('heading', { name: 'Setlists', exact: true });
const count = (page) => page.locator('.export-setlists-header__count');
const exportButton = (page) => page.getByRole('button', { name: 'Export', exact: true });
const cancel = (page) => page.getByRole('button', { name: 'Cancel' });
const rows = (page) => page.locator('.checkbox-row');
const rowOf = (page, name) => rows(page).filter({ has: page.locator('.checkbox-row__name', { hasText: name }) });
const today = (page) => page.evaluate(() => {
  const now = new Date();
  return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
});

// Two more setlists beside the sample one (four songs): "Wedding" changed last, with
// a song of the sample setlist, a song of no other setlist and an id of no song;
// "Empty" changed first, with no songs.
const WEDDING = {
  id: 'wedding', name: 'Wedding', songIds: ['sample-ticha-noc', 'gone', 'sample-amazing-grace'],
  createdAt: '2099-01-01T10:00:00.000Z', updatedAt: '2099-01-01T10:00:00.000Z',
};
const EMPTY = {
  id: 'empty', name: 'Empty', songIds: [],
  createdAt: '1999-01-01T10:00:00.000Z', updatedAt: '1999-01-01T10:00:00.000Z',
};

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

// Rules (The More menu; Export setlists; UX): the item opens the screen at
// #/export-setlists as a new history entry; the heading, "0 selected", all setlists in
// the Setlists screen's order with the number of their songs that exist, none
// checked; Cancel and a disabled Export at the bottom; no search, no tab bar, no back
// button. Checking a setlist counts it and enables Export; unchecking disables it.
// Rules (Export setlists; File names): Export downloads setlist-setlists-<date>.json
// with the checked setlists in the Setlists screen's order (not the order they were
// checked), without the id of a song that no longer exists, an empty setlist too, and
// their songs once each in the Songs screen's order; then the Setlists screen shows
// again; nothing changes.
test('Export downloads the checked setlists with their songs and closes the screen', async ({ page }) => {
  await page.goto('./#/setlists');
  await expect(page.locator('.setlist-row').first()).toBeVisible();
  await inStore(page, 'setlists', 'put', [WEDDING, EMPTY]);
  await page.reload();
  await expect(page.locator('.setlist-row')).toHaveCount(4);
  const index = await entryIndex(page);
  const storedBefore = await inStore(page, 'setlists', 'getAll');

  await test.step('Export setlists opens the screen with all setlists unchecked', async () => {
    await page.getByRole('button', { name: 'More' }).click();
    await page.getByRole('menuitem', { name: 'Export setlists' }).click();
    await expect(heading(page)).toBeVisible();
    expect(await hash(page)).toBe('#/export-setlists');
    expect(await entryIndex(page)).toBe(index + 1);
    await expect(count(page)).toHaveText('0 selected');
    await expect(rows(page).locator('.checkbox-row__name')).toHaveText(['Wedding', 'Campfire evening', 'Sample setlist', 'Empty']);
    await expect(rows(page).locator('.checkbox-row__count')).toHaveText(['2 songs', '4 songs', '5 songs', '0 songs']);
    await expect(rows(page).getByRole('checkbox', { checked: true })).toHaveCount(0);
    await expect(page.getByRole('searchbox')).toHaveCount(0);
    await expect(page.locator('.tab-bar')).toHaveCount(0);
    await expect(page.locator('.back-button')).toHaveCount(0);
    await expect(exportButton(page)).toBeDisabled();
    for (const button of [cancel(page), exportButton(page)]) await expect(button).toBeInViewport({ ratio: 1 });
    // The card list (T-169): each row at least --row-height (90 px, 86 px with a mouse).
    const mouse = await page.evaluate(() => matchMedia('(hover: hover) and (pointer: fine)').matches);
    expect((await rows(page).first().boundingBox()).height).toBeGreaterThanOrEqual(mouse ? 86 : 90);
  });

  await test.step('checking and unchecking a setlist', async () => {
    await rowOf(page, 'Wedding').click();
    await expect(count(page)).toHaveText('1 selected');
    await expect(exportButton(page)).toBeEnabled();
    await rowOf(page, 'Wedding').click();
    await expect(count(page)).toHaveText('0 selected');
    await expect(exportButton(page)).toBeDisabled();
  });

  await rowOf(page, 'Empty').click();
  await rowOf(page, 'Sample setlist').click();
  await rowOf(page, 'Wedding').click();
  await expect(count(page)).toHaveText('3 selected');

  const { name, file } = await downloadExport(page);
  expect(name).toBe(`setlist-setlists-${await today(page)}.json`);
  expect(file).toMatchObject({ app: 'setlist', jsonVersion: 1 });
  expect(file.setlists.map((setlist) => setlist.name)).toEqual(['Wedding', 'Sample setlist', 'Empty']);
  expect(file.setlists[0]).toEqual({ ...WEDDING, songIds: ['sample-ticha-noc', 'sample-amazing-grace'] });
  expect(file.songs.map((song) => song.title)).toEqual(['A od Prešova', 'Amazing Grace', 'Greensleeves', 'House of the Rising Sun', 'Tichá noc', 'When the Saints Go Marching In']);

  await expect(setlistsHeading(page)).toBeVisible();
  expect(await entryIndex(page)).toBe(index);
  expect(await inStore(page, 'setlists', 'getAll')).toEqual(storedBefore);
});
