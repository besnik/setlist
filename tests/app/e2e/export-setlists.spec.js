// Export setlists (product spec import-export.md: Export setlists, File names, Sending
// the file out; "Export setlists screen"): Export setlists… in the More menu of the
// Setlists screen opens the screen as a new history entry; the heading, the count, all
// setlists unchecked with their song counts in the Setlists screen's order, Export
// disabled, no search; Export downloads one file with the checked setlists and their
// songs once each, leaves out a setlist deleted meanwhile and a song that no longer
// exists, and closes the screen; Cancel, Escape and Back (also after a direct
// address); the empty state; the share menu (shared, closed); storage that cannot be
// read; the layout on a 320 px phone.

import { readFile } from 'node:fs/promises';
import { test, expect } from '@playwright/test';
import { inStore } from '../stored.js';

const READ_FAILURE = "Could not read your songs. The device's storage is not available.";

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
  createdAt: '2000-01-01T10:00:00.000Z', updatedAt: '2000-01-01T10:00:00.000Z',
};

// Stores the setlists above and opens Export setlists from the More menu of the Setlists screen.
async function openExport(page) {
  await page.goto('./#/setlists');
  await expect(page.locator('.setlist-row').first()).toBeVisible();
  await inStore(page, 'setlists', 'put', [WEDDING, EMPTY]);
  await page.reload();
  await expect(page.locator('.setlist-row')).toHaveCount(3);
  await page.getByRole('button', { name: 'More' }).click();
  await page.getByRole('menuitem', { name: 'Export setlists…' }).click();
  await expect(heading(page)).toBeVisible();
}

// Taps Export and returns the downloaded file's name and parsed content.
async function downloadExport(page) {
  const downloading = page.waitForEvent('download');
  await exportButton(page).click();
  const download = await downloading;
  return { name: download.suggestedFilename(), file: JSON.parse(await readFile(await download.path(), 'utf8')) };
}

// A browser that cannot share files (WebKit in CI emulates an iPhone); the touch tests
// below put a stub of it back.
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
test('Export setlists… opens the screen with all setlists unchecked', async ({ page }) => {
  await page.goto('./#/setlists');
  await expect(page.locator('.setlist-row').first()).toBeVisible();
  await inStore(page, 'setlists', 'put', [WEDDING, EMPTY]);
  await page.reload();
  await expect(page.locator('.setlist-row')).toHaveCount(3);
  const index = await entryIndex(page);
  await page.getByRole('button', { name: 'More' }).click();
  await page.getByRole('menuitem', { name: 'Export setlists…' }).click();
  await expect(heading(page)).toBeVisible();

  expect(await hash(page)).toBe('#/export-setlists');
  expect(await entryIndex(page)).toBe(index + 1);
  await expect(count(page)).toHaveText('0 selected');
  await expect(rows(page).locator('.checkbox-row__name')).toHaveText(['Wedding', 'Sample setlist', 'Empty']);
  await expect(rows(page).locator('.checkbox-row__count')).toHaveText(['2 songs', '4 songs', '0 songs']);
  await expect(rows(page).getByRole('checkbox', { checked: true })).toHaveCount(0);
  await expect(page.getByRole('searchbox')).toHaveCount(0);
  await expect(page.locator('.tab-bar')).toHaveCount(0);
  await expect(page.locator('.back-button')).toHaveCount(0);
  await expect(exportButton(page)).toBeDisabled();
  for (const button of [cancel(page), exportButton(page)]) await expect(button).toBeInViewport({ ratio: 1 });

  await rowOf(page, 'Wedding').click();
  await expect(count(page)).toHaveText('1 selected');
  await expect(exportButton(page)).toBeEnabled();
  await rowOf(page, 'Wedding').click();
  await expect(count(page)).toHaveText('0 selected');
  await expect(exportButton(page)).toBeDisabled();
});

// Rules (Export setlists; File names): Export downloads setlist-setlists-<date>.json
// with the checked setlists in the Setlists screen's order (not the order they were
// checked), without the id of a song that no longer exists, an empty setlist too, and
// their songs once each in the Songs screen's order; then the Setlists screen shows
// again; nothing changes.
test('Export downloads the checked setlists with their songs and closes the screen', async ({ page }) => {
  await openExport(page);
  const storedBefore = await inStore(page, 'setlists', 'getAll');
  const index = await entryIndex(page);
  await rowOf(page, 'Empty').click();
  await rowOf(page, 'Sample setlist').click();
  await rowOf(page, 'Wedding').click();
  await expect(count(page)).toHaveText('3 selected');

  const { name, file } = await downloadExport(page);
  expect(name).toBe(`setlist-setlists-${await today(page)}.json`);
  expect(file).toMatchObject({ app: 'setlist', fileVersion: 1 });
  expect(file.setlists.map((setlist) => setlist.name)).toEqual(['Wedding', 'Sample setlist', 'Empty']);
  expect(file.setlists[0]).toEqual({ ...WEDDING, songIds: ['sample-ticha-noc', 'sample-amazing-grace'] });
  expect(file.songs.map((song) => song.title)).toEqual(['Amazing Grace', 'Greensleeves', 'House of the Rising Sun', 'Tichá noc', 'When the Saints Go Marching In']);

  await expect(setlistsHeading(page)).toBeVisible();
  expect(await entryIndex(page)).toBe(index - 1);
  expect(await inStore(page, 'setlists', 'getAll')).toEqual(storedBefore);
});

// Rule (Export setlists): one checked setlist is named the same way; a checked setlist
// deleted in another tab is left out of the file.
test('a setlist deleted meanwhile is left out', async ({ page }) => {
  await openExport(page);
  await rowOf(page, 'Wedding').click();
  await rowOf(page, 'Empty').click();
  await page.evaluate(() => new Promise((resolve, reject) => {
    const open = indexedDB.open('setlist');
    open.onsuccess = () => {
      const transaction = open.result.transaction('setlists', 'readwrite');
      transaction.objectStore('setlists').delete('wedding');
      transaction.oncomplete = () => { open.result.close(); resolve(); };
      transaction.onabort = () => reject(transaction.error);
    };
  }));
  const { name, file } = await downloadExport(page);
  expect(name).toBe(`setlist-setlists-${await today(page)}.json`);
  expect(file.setlists.map((setlist) => setlist.name)).toEqual(['Empty']);
  expect(file.songs).toEqual([]);
});

// Rules (Export setlists): Cancel, Escape and Back close the screen without a question
// and show the Setlists screen; it does not stay in the history. Opened by its
// address, Cancel shows the Setlists screen in place of the address.
test('Cancel, Escape and Back close the screen', async ({ page }) => {
  await openExport(page);
  const index = await entryIndex(page);
  await rowOf(page, 'Wedding').click();
  await cancel(page).click();
  await expect(setlistsHeading(page)).toBeVisible();
  expect(await entryIndex(page)).toBe(index - 1);

  await page.getByRole('button', { name: 'More' }).click();
  await page.getByRole('menuitem', { name: 'Export setlists…' }).click();
  await expect(heading(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(setlistsHeading(page)).toBeVisible();

  await page.getByRole('button', { name: 'More' }).click();
  await page.getByRole('menuitem', { name: 'Export setlists…' }).click();
  await expect(heading(page)).toBeVisible();
  await page.goBack();
  await expect(setlistsHeading(page)).toBeVisible();
  expect(await page.locator('dialog[open]').count()).toBe(0);

  await page.goto('./#/export-setlists');
  await expect(heading(page)).toBeVisible();
  const entries = await page.evaluate(() => history.length);
  await cancel(page).click();
  await expect(setlistsHeading(page)).toBeVisible();
  expect(await hash(page)).toBe('#/setlists');
  expect(await page.evaluate(() => history.length)).toBe(entries);
});

// Rule (Export setlists): no setlists shows "No setlists yet."; Export stays disabled.
test('no setlists shows "No setlists yet."', async ({ page }) => {
  await page.goto('./#/setlists');
  await expect(page.locator('.setlist-row').first()).toBeVisible();
  await inStore(page, 'setlists', 'clear');
  await page.goto('./#/export-setlists');
  await expect(page.locator('.empty-state')).toHaveText('No setlists yet.');
  await expect(exportButton(page)).toBeDisabled();
});

// Rule (Export setlists): storage that cannot be read writes nothing; the message shows
// at the top and the screen stays with its setlists checked.
test('storage that cannot be read shows a message and writes nothing', async ({ page }) => {
  await page.addInitScript(() => {
    IDBFactory.prototype.open = () => { throw new DOMException('Storage is not allowed', 'SecurityError'); };
  });
  let downloads = 0;
  page.on('download', () => { downloads += 1; });
  await page.goto('./#/export-setlists');
  await rowOf(page, 'Sample setlist').click(); // the sample setlist, in memory
  await exportButton(page).click();
  await expect(page.getByRole('alert')).toHaveText(READ_FAILURE);
  await expect(heading(page)).toBeVisible();
  await expect(rowOf(page, 'Sample setlist').getByRole('checkbox')).toBeChecked();
  expect(downloads).toBe(0);
});

// Design: on a 320 px phone the page does not scroll sideways, a long name ends with an
// ellipsis, the bar's two buttons share the column and the last row is not hidden
// behind the bar.
test('the screen fits a 320 px phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('./#/setlists');
  await expect(page.locator('.setlist-row').first()).toBeVisible();
  const long = { ...EMPTY, id: 'long', name: 'A very long setlist name for the Friday gig at the Old Town Hall' };
  await inStore(page, 'setlists', 'put', [long]);
  await page.goto('./#/export-setlists');
  await expect(heading(page)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  const name = rowOf(page, 'A very long').locator('.checkbox-row__name');
  expect(await name.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true);
  const [left, right] = [await cancel(page).boundingBox(), await exportButton(page).boundingBox()];
  expect(Math.abs(left.width - right.width)).toBeLessThanOrEqual(1);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  const last = await rows(page).last().boundingBox();
  const bar = await page.locator('.action-bar').boundingBox();
  expect(last.y + last.height).toBeLessThanOrEqual(bar.y);
});

test.describe('on a touch device', () => {
  test.use({ hasTouch: true });

  // A stub of the share menu: `outcome` is what it does — share, or reject with a name.
  const stubShare = (page, outcome) => page.addInitScript((result) => {
    window.shared = [];
    navigator.canShare = ({ files }) => files.every((file) => file instanceof File);
    navigator.share = async ({ files }) => {
      window.shared.push(...await Promise.all(files.map(async (file) => ({ name: file.name, text: await file.text() }))));
      if (result !== 'share') throw new DOMException('stub', result);
    };
  }, outcome);

  // Rules (Export setlists; Sending the file out): shared, the screen closes.
  test('a shared file closes the screen', async ({ page }) => {
    await stubShare(page, 'share');
    await openExport(page);
    await rowOf(page, 'Sample setlist').click();
    await exportButton(page).click();
    await expect(setlistsHeading(page)).toBeVisible();
    const [shared] = await page.evaluate(() => window.shared);
    expect(shared.name).toBe(`setlist-setlists-${await today(page)}.json`);
    expect(JSON.parse(shared.text).setlists.map((setlist) => setlist.name)).toEqual(['Sample setlist']);
  });

  // Rule (Export setlists): the share menu closed without a choice — the screen stays
  // open with its setlists checked, no message.
  test('a closed share menu keeps the screen open', async ({ page }) => {
    await stubShare(page, 'AbortError');
    await openExport(page);
    await rowOf(page, 'Sample setlist').click();
    await exportButton(page).click();
    await expect.poll(() => page.evaluate(() => window.shared.length)).toBe(1);
    await page.waitForTimeout(300); // a close or a message would come now
    await expect(heading(page)).toBeVisible();
    await expect(rowOf(page, 'Sample setlist').getByRole('checkbox')).toBeChecked();
    await expect(page.getByRole('alert')).toHaveCount(0);
  });
});
