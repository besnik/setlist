// Export songs (product spec import-export.md: Export songs, File names, Sending the
// file out; "Export songs screen"): Export songs… in the More menu opens the screen as
// a new history entry; the heading, the count, all songs unchecked, Export disabled;
// the search (a checked song filtered out stays checked) and the empty states; Export
// downloads one file with the checked songs in the Songs screen's order and no
// setlists, leaves out a song deleted meanwhile and closes the screen; Cancel, Escape
// and Back (also after a direct address); the share menu (shared, closed); storage
// that cannot be read; the layout on a 320 px phone.

import { readFile } from 'node:fs/promises';
import { test, expect } from '@playwright/test';
import { inStore } from '../stored.js';

const READ_FAILURE = "Could not read your songs. The device's storage is not available.";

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

// Opens Export songs from the More menu of the list screen at `address`.
async function openExport(page, address = './') {
  await page.goto(address);
  await expect(page.locator(address === './' ? '.song-row' : '.setlist-row').first()).toBeVisible();
  await page.getByRole('button', { name: 'More' }).click();
  await page.getByRole('menuitem', { name: 'Export songs…' }).click();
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

// Rules (The More menu; Export songs; UX): the item opens the screen at #/export as a
// new history entry; the heading, "0 selected", an empty search field, all songs
// sorted as on the Songs screen and none checked; Cancel and a disabled Export in the
// bar at the bottom of the window; no tab bar, no back button. Checking a song counts
// it and enables Export; unchecking the last disables it again.
test('Export songs… opens the screen with all songs unchecked', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('.song-row__title')).toHaveCount(7);
  const titles = await page.locator('.song-row__title').allTextContents();
  const index = await entryIndex(page);
  await openExport(page);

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

  await rowOf(page, 'Tichá noc').click();
  await expect(count(page)).toHaveText('1 selected');
  await expect(exportButton(page)).toBeEnabled();
  await rowOf(page, 'Tichá noc').click();
  await expect(count(page)).toHaveText('0 selected');
  await expect(exportButton(page)).toBeDisabled();
});

// Rules (Export songs; File names): the search filters the rows and a checked song
// filtered out stays checked; Export downloads setlist-songs-<date>.json with the
// checked songs in the order of the Songs screen (not the order they were checked)
// and no setlists, then the screen it was opened from shows again; nothing changes.
test('Export downloads the checked songs and closes the screen', async ({ page }) => {
  await openExport(page, './#/setlists');
  const storedBefore = await inStore(page, 'songs', 'getAll');
  const index = await entryIndex(page);
  await rowOf(page, 'Tichá noc').click();
  await search(page).fill('amazing');
  await expect(rows(page)).toHaveCount(1);
  await rowOf(page, 'Amazing Grace').click();
  await search(page).fill('zzz');
  await expect(page.locator('.empty-state')).toHaveText('No songs found.');
  await search(page).fill('');
  await expect(rowOf(page, 'Tichá noc').getByRole('checkbox')).toBeChecked();
  await expect(count(page)).toHaveText('2 selected');

  const { name, file } = await downloadExport(page);
  expect(name).toBe(`setlist-songs-${await today(page)}.json`);
  expect(file).toMatchObject({ app: 'setlist', fileVersion: 1, setlists: [] });
  expect(file.songs.map((song) => song.title)).toEqual(['Amazing Grace', 'Tichá noc']);
  expect(file.songs[0]).toEqual(storedBefore.find((song) => song.id === 'sample-amazing-grace'));

  await expect(page.getByRole('heading', { name: 'Setlists' })).toBeVisible();
  expect(await entryIndex(page)).toBe(index - 1);
  expect(await inStore(page, 'songs', 'getAll')).toEqual(storedBefore);
});

// Rule (Export songs): a checked song deleted in another tab is left out of the file.
test('a song deleted meanwhile is left out', async ({ page }) => {
  await openExport(page);
  await rowOf(page, 'Tichá noc').click();
  await rowOf(page, 'Greensleeves').click();
  await page.evaluate(() => new Promise((resolve, reject) => {
    const open = indexedDB.open('setlist');
    open.onsuccess = () => {
      const transaction = open.result.transaction('songs', 'readwrite');
      transaction.objectStore('songs').delete('sample-greensleeves');
      transaction.oncomplete = () => { open.result.close(); resolve(); };
      transaction.onabort = () => reject(transaction.error);
    };
  }));
  const { file } = await downloadExport(page);
  expect(file.songs.map((song) => song.title)).toEqual(['Tichá noc']);
});

// Rules (Export songs): Cancel, Escape and Back close the screen without a question and
// show the screen it was opened from; it does not stay in the history. Opened by its
// address, Cancel shows the Songs screen.
test('Cancel, Escape and Back close the screen', async ({ page }) => {
  await openExport(page, './#/setlists');
  const index = await entryIndex(page);
  await rowOf(page, 'Tichá noc').click();
  await cancel(page).click();
  await expect(page.getByRole('heading', { name: 'Setlists' })).toBeVisible();
  expect(await entryIndex(page)).toBe(index - 1);

  await openExport(page);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'Songs', exact: true })).toBeVisible();

  await openExport(page);
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Songs', exact: true })).toBeVisible();
  expect(await page.locator('dialog[open]').count()).toBe(0);

  await page.goto('./#/export');
  await expect(heading(page)).toBeVisible();
  await cancel(page).click();
  await expect(page.getByRole('heading', { name: 'Songs', exact: true })).toBeVisible();
  expect(await hash(page)).toBe('');
});

// Rule (Export songs): an empty library shows "No songs yet."; Export stays disabled.
test('an empty library shows "No songs yet."', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('.song-row').first()).toBeVisible();
  await inStore(page, 'songs', 'clear');
  await page.goto('./#/export');
  await expect(page.locator('.empty-state')).toHaveText('No songs yet.');
  await expect(exportButton(page)).toBeDisabled();
});

// Rule (Export songs; reading fails): storage that cannot be read writes nothing; the
// message shows at the top and the screen stays with its songs checked.
test('storage that cannot be read shows a message and writes nothing', async ({ page }) => {
  await page.addInitScript(() => {
    IDBFactory.prototype.open = () => { throw new DOMException('Storage is not allowed', 'SecurityError'); };
  });
  let downloads = 0;
  page.on('download', () => { downloads += 1; });
  await page.goto('./#/export');
  await rowOf(page, 'Tichá noc').click(); // the sample songs, in memory
  await exportButton(page).click();
  await expect(page.getByRole('alert')).toHaveText(READ_FAILURE);
  await expect(heading(page)).toBeVisible();
  await expect(rowOf(page, 'Tichá noc').getByRole('checkbox')).toBeChecked();
  expect(downloads).toBe(0);
});

// Design: the layout of the song picker on a 320 px phone — the bar's two buttons
// share the column, the last row is not hidden behind the bar.
test('the screen fits a 320 px phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('./#/export');
  await expect(heading(page)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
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

  // Rules (Export songs; Sending the file out): shared, the screen closes.
  test('a shared file closes the screen', async ({ page }) => {
    await stubShare(page, 'share');
    await openExport(page);
    await rowOf(page, 'Tichá noc').click();
    await exportButton(page).click();
    await expect(page.getByRole('heading', { name: 'Songs', exact: true })).toBeVisible();
    const [shared] = await page.evaluate(() => window.shared);
    expect(shared.name).toBe(`setlist-songs-${await today(page)}.json`);
    expect(JSON.parse(shared.text).songs.map((song) => song.title)).toEqual(['Tichá noc']);
  });

  // Rule (Export songs): the share menu closed without a choice — the screen stays
  // open with its songs checked, no message.
  test('a closed share menu keeps the screen open', async ({ page }) => {
    await stubShare(page, 'AbortError');
    await openExport(page);
    await rowOf(page, 'Tichá noc').click();
    await exportButton(page).click();
    await expect.poll(() => page.evaluate(() => window.shared.length)).toBe(1);
    await page.waitForTimeout(300); // a close or a message would come now
    await expect(heading(page)).toBeVisible();
    await expect(rowOf(page, 'Tichá noc').getByRole('checkbox')).toBeChecked();
    await expect(page.getByRole('alert')).toHaveCount(0);
  });
});
