// The More menu and Back up all (product spec import-export.md: The More menu, Sending
// the file out, Back up all; design guidelines, "Components (M8)"): the menu on the
// Songs and Setlists screens (taps, keys, Escape, a tap outside, Back, the browser's
// own close), its place below the button, the backup file (its name, its content,
// damaged records left out, an empty songbook, nothing changed), the share menu on a
// touch device (a stub of navigator.share: shared, closed, refused) and storage that
// cannot be read.

import { readFile } from 'node:fs/promises';
import { test, expect } from '@playwright/test';
import { expectNear } from '../pixels.js';

const moreButton = (page) => page.getByRole('button', { name: 'More' });
const menu = (page) => page.getByRole('menu', { name: 'More' });
const backUpAll = (page) => page.getByRole('menuitem', { name: 'Back up all' });
const focusedName = (page) => page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent);
const openDialogs = (page) => page.locator('dialog[open]').count();
const historyLength = (page) => page.evaluate(() => history.length);

// Runs one request on a store of the app's database from the page: 'getAll', 'clear'
// or 'put' (a list of records).
function inStore(page, store, operation, argument) {
  return page.evaluate(
    ([name, op, arg]) => new Promise((resolve, reject) => {
      const open = indexedDB.open('setlist');
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const db = open.result;
        const transaction = db.transaction(name, 'readwrite');
        const objects = transaction.objectStore(name);
        const request = op === 'put' ? arg.map((record) => objects.put(record)).at(-1) : objects[op](arg);
        transaction.oncomplete = () => { db.close(); resolve(request.result); };
        transaction.onabort = () => reject(transaction.error);
      };
    }),
    [store, operation, argument],
  );
}

/** Backs up all and returns the downloaded file's name and parsed content. */
async function downloadBackup(page) {
  const downloading = page.waitForEvent('download');
  await moreButton(page).click();
  await backUpAll(page).click();
  const download = await downloading;
  return { name: download.suggestedFilename(), file: JSON.parse(await readFile(await download.path(), 'utf8')) };
}

const today = (page) => page.evaluate(() => {
  const now = new Date();
  return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
});

// A browser that cannot share files (WebKit in CI emulates an iPhone); the tests of
// the share menu below put a stub of it back.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    delete Navigator.prototype.share;
    delete Navigator.prototype.canShare;
  });
});

// Rules: the More button on both screens opens the same menu with the focus on its
// first item; Escape and a tap outside close it without doing anything, the focus
// returns to More, the address and the history stay.
for (const [screen, address, heading] of [['Songs', './', 'Songs'], ['Setlists', './#/setlists', 'Setlists']]) {
  test(`the More menu on the ${screen} screen opens and closes without doing anything`, async ({ page }) => {
    await page.goto(address);
    await expect(page.getByRole('heading', { name: heading })).toBeVisible();
    const url = page.url();
    const entries = await historyLength(page);

    await moreButton(page).click();
    await expect(menu(page)).toBeVisible();
    await expect(moreButton(page)).toHaveAttribute('aria-expanded', 'true');
    await expect(menu(page).getByRole('menuitem')).toHaveText(['Back up all']);
    await expect(backUpAll(page)).toBeFocused();

    await page.keyboard.press('Escape');
    await expect(menu(page)).toBeHidden();
    await expect(moreButton(page)).toHaveAttribute('aria-expanded', 'false');
    expect(await focusedName(page)).toBe('More');

    // A tap outside, on a row of the list: the menu closes and the row does not open.
    await moreButton(page).click();
    await expect(menu(page)).toBeVisible();
    const row = page.locator(screen === 'Songs' ? '.song-row' : '.setlist-row').first();
    const box = await row.boundingBox();
    await page.mouse.click(box.x + 10, box.y + box.height - 8);
    await expect(menu(page)).toBeHidden();
    expect(await focusedName(page)).toBe('More');
    await expect(page.getByRole('heading', { name: heading })).toBeVisible();
    expect(page.url()).toBe(url);
    expect(await historyLength(page)).toBe(entries);
  });
}

// Rules: the keys — Enter on More opens the menu, the arrows, Home and End move between
// the items and keep the focus in the menu, Space chooses the focused item.
test('the menu works with the keys', async ({ page }) => {
  await page.goto('./');
  await moreButton(page).focus();
  await page.keyboard.press('Enter');
  await expect(backUpAll(page)).toBeFocused();
  for (const key of ['ArrowDown', 'ArrowUp', 'End', 'Home']) {
    await page.keyboard.press(key);
    await expect(backUpAll(page), key).toBeFocused();
  }
  const downloading = page.waitForEvent('download');
  await page.keyboard.press('Space');
  await downloading;
  await expect(menu(page)).toBeHidden();
  expect(await focusedName(page)).toBe('More');
});

// Rules: opening the menu adds nothing to the history; Back acts as without the menu
// and closes it. A close made by the browser itself (Android's back gesture) closes it
// without a choice, and the menu opens again.
test('Back and the browser closing the menu', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Songs' })).toBeVisible();
  await page.goto('./#/setlists');
  await moreButton(page).click();
  await expect(menu(page)).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Songs' })).toBeVisible();
  expect(await openDialogs(page)).toBe(0);
  await page.goForward();
  await expect(page.getByRole('heading', { name: 'Setlists' })).toBeVisible();
  expect(await openDialogs(page)).toBe(0);

  await moreButton(page).click();
  await expect(menu(page)).toBeVisible();
  await page.evaluate(() => document.getElementById('more-menu').close());
  await expect(moreButton(page)).toHaveAttribute('aria-expanded', 'false');
  expect(await focusedName(page)).toBe('More');
  await moreButton(page).click();
  await expect(menu(page)).toBeVisible();
});

// Design: More is right-most, the Add button 8 px to its left; the menu is 240 px
// wide, 4 px below the button, its right edge on the button's; it scrolls with the page.
test('the More button and the menu are placed as designed on a 320 px phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('./');
  const add = await page.getByRole('link', { name: 'Add song' }).boundingBox();
  const more = await moreButton(page).boundingBox();
  expect(more.width).toBe(44);
  expectNear(more.x - (add.x + add.width), 8, 'gap between Add and More');
  expectNear(320 - (more.x + more.width), 16, 'More at the right edge of the column');
  const title = await page.getByRole('heading', { name: 'Songs' }).boundingBox();
  expect(title.x + title.width, 'the title fits beside the buttons').toBeLessThanOrEqual(add.x);

  await moreButton(page).click();
  const card = await page.locator('#more-menu').boundingBox();
  expectNear(card.width, 240, 'menu width');
  expectNear(card.y, more.y + more.height + 4, 'menu top');
  expectNear(card.x + card.width, more.x + more.width, 'menu right edge');
  const item = await backUpAll(page).boundingBox();
  expectNear(item.height, 48, 'item height');

  await page.evaluate(() => window.scrollBy(0, 200)); // no mouse wheel in mobile WebKit (CI)
  await expect.poll(async () => (await page.locator('#more-menu').boundingBox()).y).toBeLessThan(card.y - 100);
});

// Rules: Back up all downloads one file named setlist-backup-<date>.json with all good
// songs and setlists (damaged records left out) in the Setlist file format; the
// export changes nothing.
test('Back up all downloads every song and setlist', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  const times = { createdAt: '2026-10-01T08:00:00.000Z', updatedAt: '2026-10-02T08:00:00.000Z' };
  await inStore(page, 'songs', 'put', [
    { id: 'mine', title: 'Mine', artist: '<b>Me</b>', key: 'Am', format: 'chordpro', notation: 'german', text: '[Am]la', source: 'book', importedAt: '2026-10-01', ...times },
    { id: 'damaged', title: 12, text: 'secret words' },
  ]);
  await inStore(page, 'setlists', 'put', [
    { id: 'gig', name: 'Friday gig', songIds: ['mine', 'sample-amazing-grace'], ...times },
    { id: 'broken', name: '' },
  ]);
  const storedBefore = await inStore(page, 'songs', 'getAll');
  await page.reload();

  const { name, file } = await downloadBackup(page);
  expect(name).toBe(`setlist-backup-${await today(page)}.json`);
  expect(file).toMatchObject({ app: 'setlist', fileVersion: 1 });
  expect(Date.parse(file.exportedAt)).not.toBeNaN();
  expect(file.songs).toHaveLength(8);
  expect(file.songs.map((song) => song.id)).not.toContain('damaged');
  expect(file.songs.find((song) => song.id === 'mine')).toEqual({
    id: 'mine', title: 'Mine', artist: '<b>Me</b>', key: 'Am', format: 'chordpro', notation: 'german', text: '[Am]la',
    source: 'book', importedAt: '2026-10-01', ...times,
  });
  expect(file.setlists.map((setlist) => setlist.id).sort()).toEqual(['gig', 'sample-setlist']);
  expect(file.setlists.find((setlist) => setlist.id === 'gig')).toEqual({ id: 'gig', name: 'Friday gig', songIds: ['mine', 'sample-amazing-grace'], ...times });

  expect(await inStore(page, 'songs', 'getAll')).toEqual(storedBefore);
  expect(await openDialogs(page)).toBe(0);
});

// Rule: with no songs and no setlists the backup is still written, empty.
test('an empty songbook gives an empty backup', async ({ page }) => {
  await page.goto('./#/setlists');
  await expect(page.getByRole('heading', { name: 'Setlists' })).toBeVisible();
  await inStore(page, 'songs', 'clear');
  await inStore(page, 'setlists', 'clear');
  await page.reload();
  await expect(page.getByText('0 setlists')).toBeVisible();
  const { file } = await downloadBackup(page);
  expect(file).toMatchObject({ app: 'setlist', fileVersion: 1, songs: [], setlists: [] });
});

// Rule: given the songs cannot be read, nothing is written and a message shows.
test('storage that cannot be read shows a message and writes nothing', async ({ page }) => {
  await page.addInitScript(() => {
    IDBFactory.prototype.open = () => { throw new DOMException('Storage is not allowed', 'SecurityError'); };
  });
  let downloads = 0;
  page.on('download', () => { downloads += 1; });
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible(); // the sample songs, in memory
  await moreButton(page).click();
  await backUpAll(page).click();
  const message = page.getByRole('dialog', { name: 'Back up all' });
  await expect(message).toContainText("Could not read your songs. The device's storage is not available.");
  await message.getByRole('button', { name: 'Close' }).click();
  await expect(message).toBeHidden();
  expect(await focusedName(page)).toBe('More');
  expect(downloads).toBe(0);
});

test.describe('on a touch device', () => {
  test.use({ hasTouch: true });

  // A stub of the share menu: `outcome` is what it does — share, or reject with a name.
  const stubShare = (page, outcome) => page.addInitScript((result) => {
    window.shared = [];
    navigator.canShare = ({ files }) => files.every((file) => file instanceof File);
    navigator.share = async ({ files }) => {
      window.shared.push(...await Promise.all(files.map(async (file) => ({ name: file.name, type: file.type, text: await file.text() }))));
      if (result !== 'share') throw new DOMException('stub', result);
    };
  }, outcome);

  // Rule: on a touch device that can share files, the share menu opens with the file; nothing is downloaded.
  test('Back up all opens the share menu with the file', async ({ page }) => {
    await stubShare(page, 'share');
    let downloads = 0;
    page.on('download', () => { downloads += 1; });
    await page.goto('./');
    await moreButton(page).click();
    await backUpAll(page).click();
    await expect.poll(() => page.evaluate(() => window.shared.length)).toBe(1);
    const [shared] = await page.evaluate(() => window.shared);
    expect(shared.name).toBe(`setlist-backup-${await today(page)}.json`);
    expect(shared.type).toBe('application/json');
    expect(JSON.parse(shared.text)).toMatchObject({ app: 'setlist', fileVersion: 1 });
    expect(JSON.parse(shared.text).songs).toHaveLength(7);
    expect(downloads).toBe(0);
    expect(await openDialogs(page)).toBe(0);
  });

  // Rule: the share menu closed without a choice: nothing else happens, no message.
  test('a closed share menu does nothing else', async ({ page }) => {
    await stubShare(page, 'AbortError');
    let downloads = 0;
    page.on('download', () => { downloads += 1; });
    await page.goto('./');
    await moreButton(page).click();
    await backUpAll(page).click();
    await expect.poll(() => page.evaluate(() => window.shared.length)).toBe(1);
    await page.waitForTimeout(300); // a download or a message would come now
    expect(downloads).toBe(0);
    expect(await openDialogs(page)).toBe(0);
  });

  // Rule: a share menu the browser refuses (or that fails otherwise): the file is downloaded instead.
  for (const failure of ['NotAllowedError', 'InvalidStateError']) {
    test(`a share menu failing with ${failure} downloads the file`, async ({ page }) => {
      await stubShare(page, failure);
      await page.goto('./');
      const { name } = await downloadBackup(page);
      expect(name).toBe(`setlist-backup-${await today(page)}.json`);
    });
  }
});
