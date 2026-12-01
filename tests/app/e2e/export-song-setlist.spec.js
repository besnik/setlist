// Export a song and a setlist (product spec import-export.md: The More menu, File
// names, Export a song, Export a setlist, Export a song or a setlist: reading fails;
// design guidelines, "Components (M8)"): the More button of the Setlist screen and of
// the Song view (its place, its one item, closing without a choice keeps the screen),
// the files (names, content, the setlist's order, missing songs left out, an empty
// setlist, nothing changed), no More button in play mode, storage that cannot be read,
// and a song or a setlist deleted in another tab meanwhile.

import { readFile } from 'node:fs/promises';
import { test, expect } from '@playwright/test';
import { expectNear } from '../pixels.js';
import { inStore } from '../stored.js';

const moreButton = (page) => page.getByRole('button', { name: 'More' });
const menu = (page) => page.getByRole('menu', { name: 'More' });
const openDialogs = (page) => page.locator('dialog[open]').count();
const historyLength = (page) => page.evaluate(() => history.length);
const times = { createdAt: '2026-10-01T08:00:00.000Z', updatedAt: '2026-10-02T08:00:00.000Z' };

/** Chooses the item in the More menu and returns the downloaded file's name and parsed content. */
async function download(page, item) {
  const downloading = page.waitForEvent('download');
  await moreButton(page).click();
  await page.getByRole('menuitem', { name: item }).click();
  const file = await downloading;
  return { name: file.suggestedFilename(), file: JSON.parse(await readFile(await file.path(), 'utf8')) };
}

// A browser that cannot share files (WebKit in CI emulates an iPhone): every export is a download.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    delete Navigator.prototype.share;
    delete Navigator.prototype.canShare;
  });
});

// Rules: the More button of the Setlist screen and of the Song view opens a menu with
// its one export, focused; Escape and a tap outside close it without doing anything —
// the screen stays (Escape does not close it), the focus returns to More, the address
// and the history stay.
for (const [screen, address, heading, item] of [
  ['Setlist screen', './#/setlist/sample-setlist', 'Sample setlist', 'Export setlist'],
  ['Song view', './#/song/sample-ticha-noc', 'Tichá noc', 'Export song'],
]) {
  test(`the More menu of the ${screen} holds ${item} and closes without doing anything`, async ({ page }) => {
    await page.goto('./');
    await expect(page.getByRole('heading', { name: 'Songs' })).toBeVisible();
    await page.goto(address);
    await expect(page.getByRole('heading', { name: heading })).toBeVisible();
    const url = page.url();
    const entries = await historyLength(page);

    await moreButton(page).click();
    await expect(menu(page).getByRole('menuitem')).toHaveText([item]);
    await expect(page.getByRole('menuitem', { name: item })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(menu(page)).toBeHidden();
    await expect(moreButton(page)).toBeFocused();

    await moreButton(page).click();
    await expect(menu(page)).toBeVisible();
    await page.mouse.click(20, 400);
    await expect(menu(page)).toBeHidden();
    await expect(moreButton(page)).toBeFocused();

    await expect(page.getByRole('heading', { name: heading })).toBeVisible();
    expect(page.url()).toBe(url);
    expect(await historyLength(page)).toBe(entries);
    expect(await openDialogs(page)).toBe(0);
  });
}

// Design: at 320 px the More button is at the right of the heading, top-aligned with
// its first line, 12 px from it, at the right edge of the column; a long name wraps
// beside it. In the Song view it is in the song header, not in the stage top bar.
test('the More button is placed at the right of the heading on a 320 px phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Songs' })).toBeVisible();
  const name = 'A very long name of a setlist that wraps beside the button';
  await inStore(page, 'setlists', 'put', [{ id: 'long', name, songIds: [], ...times }]);

  for (const [address, heading] of [['./#/setlist/long', name], ['./#/song/sample-house-of-the-rising-sun', 'House of the Rising Sun']]) {
    await page.goto(address);
    const title = await page.getByRole('heading', { name: heading }).boundingBox();
    const more = await moreButton(page).boundingBox();
    expect(more.width).toBe(44);
    expectNear(more.y, title.y, `${heading}: More top-aligned with the heading`);
    expectNear(more.x - (title.x + title.width), 12, `${heading}: gap between the heading and More`);
    expectNear(320 - (more.x + more.width), 16, `${heading}: More at the right edge of the column`);
    expect(title.height, `${heading}: wraps`).toBeGreaterThan(40);
  }
  const bar = await page.locator('.stage-bar').boundingBox();
  expect((await moreButton(page).boundingBox()).y).toBeGreaterThanOrEqual(bar.y + bar.height);
});

// Rules: Export setlist writes the setlist and its songs in the setlist's order, a
// song that no longer exists left out of both; the file is named after the setlist
// (made safe); the export changes nothing. (No space in the name: WebKit names such a
// download with '_' in place of a space; the names are unit-tested in export-file-names.)
test('Export setlist downloads the setlist with its songs in its order', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  await inStore(page, 'songs', 'put', [{ id: 'mine', title: 'Mine', artist: 'Me', key: 'Am', text: 'la', ...times }]);
  await inStore(page, 'setlists', 'put', [
    { id: 'gig', name: 'Friday:gig/2', songIds: ['sample-greensleeves', 'gone', 'mine'], ...times },
  ]);
  const stored = { songs: await inStore(page, 'songs', 'getAll'), setlists: await inStore(page, 'setlists', 'getAll') };
  await page.goto('./#/setlist/gig');
  await expect(page.getByText('2 songs')).toBeVisible();

  const { name, file } = await download(page, 'Export setlist');
  expect(name).toBe('Friday-gig-2.json');
  expect(file).toMatchObject({ app: 'setlist', fileVersion: 1 });
  expect(file.songs.map((song) => song.id)).toEqual(['sample-greensleeves', 'mine']);
  expect(file.songs[1]).toMatchObject({ id: 'mine', title: 'Mine', artist: 'Me', key: 'Am', text: 'la', ...times });
  expect(file.setlists).toEqual([{ id: 'gig', name: 'Friday:gig/2', songIds: ['sample-greensleeves', 'mine'], ...times }]);

  expect(await inStore(page, 'songs', 'getAll')).toEqual(stored.songs);
  expect(await inStore(page, 'setlists', 'getAll')).toEqual(stored.setlists);
  await expect(page.getByRole('heading', { name: 'Friday:gig/2' })).toBeVisible();
  await expect(moreButton(page)).toBeFocused();
  expect(await openDialogs(page)).toBe(0);
});

// Rule: an empty setlist is exported too, with no songs.
test('an empty setlist is exported with no songs', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  await inStore(page, 'setlists', 'put', [{ id: 'empty', name: 'Rehearsal', songIds: [], ...times }]);
  await page.goto('./#/setlist/empty');
  const { name, file } = await download(page, 'Export setlist');
  expect(name).toBe('Rehearsal.json');
  expect(file.songs).toEqual([]);
  expect(file.setlists).toEqual([{ id: 'empty', name: 'Rehearsal', songIds: [], ...times }]);
});

// Rules: Export song writes the song alone, named after its title; the Song view
// stays. Play mode has no More button. (A title with accents keeps them: a unit test of
// domain/export-file-names.js; Chromium names such a download "download" only when the
// system has no UTF-8 locale, as in some containers.)
test('Export song downloads the song; play mode has no More button', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  const [stored] = (await inStore(page, 'songs', 'getAll')).filter((song) => song.id === 'sample-greensleeves');
  await page.goto('./#/song/sample-greensleeves');
  await expect(page.getByRole('heading', { name: 'Greensleeves' })).toBeVisible();

  const { name, file } = await download(page, 'Export song');
  expect(name).toBe('Greensleeves.json');
  expect(file).toMatchObject({ app: 'setlist', fileVersion: 1, setlists: [] });
  expect(file.songs).toEqual([stored]);
  await expect(page.getByRole('heading', { name: 'Greensleeves' })).toBeVisible();
  await expect(moreButton(page)).toBeFocused();

  await page.goto('./#/play/setlist/sample-setlist/sample-greensleeves');
  await expect(page.locator('.song-sheet')).toBeVisible();
  await expect(moreButton(page)).toHaveCount(0);
});

// Rule: given the data cannot be read, nothing is written and the message of Back up everything shows.
for (const [address, heading, item] of [
  ['./#/setlist/sample-setlist', 'Sample setlist', 'Export setlist'],
  ['./#/song/sample-ticha-noc', 'Tichá noc', 'Export song'],
]) {
  test(`${item}: storage that cannot be read shows a message and writes nothing`, async ({ page }) => {
    await page.addInitScript(() => {
      IDBFactory.prototype.open = () => { throw new DOMException('Storage is not allowed', 'SecurityError'); };
    });
    let downloads = 0;
    page.on('download', () => { downloads += 1; });
    await page.goto(address);
    await expect(page.getByRole('heading', { name: heading })).toBeVisible(); // the samples, in memory
    await moreButton(page).click();
    await page.getByRole('menuitem', { name: item }).click();
    const message = page.getByRole('dialog', { name: item });
    await expect(message).toContainText("Could not read your songs. The device's storage is not available.");
    await message.getByRole('button', { name: 'Close' }).click();
    await expect(message).toBeHidden();
    await expect(moreButton(page)).toBeFocused();
    await expect(page.getByRole('heading', { name: heading })).toBeVisible();
    expect(downloads).toBe(0);
  });
}

// A setlist or a song deleted in another tab meanwhile: nothing is written, and the
// screen goes where it goes for an unknown one (the Setlists or the Songs screen).
for (const [store, id, address, item, next] of [
  ['setlists', 'gig', './#/setlist/gig', 'Export setlist', 'Setlists'],
  ['songs', 'mine', './#/song/mine', 'Export song', 'Songs'],
]) {
  test(`${item} of a deleted one writes nothing and shows the ${next} screen`, async ({ page }) => {
    let downloads = 0;
    page.on('download', () => { downloads += 1; });
    await page.goto('./');
    await expect(page.getByText('7 songs')).toBeVisible();
    await inStore(page, 'songs', 'put', [{ id: 'mine', title: 'Mine', artist: '', key: '', text: 'la', ...times }]);
    await inStore(page, 'setlists', 'put', [{ id: 'gig', name: 'Gig', songIds: ['mine'], ...times }]);
    await page.goto(address);
    await expect(moreButton(page)).toBeVisible();
    await page.evaluate(([name, key]) => new Promise((resolve) => {
      indexedDB.open('setlist').onsuccess = ({ target: { result: db } }) => {
        const transaction = db.transaction(name, 'readwrite');
        transaction.objectStore(name).delete(key);
        transaction.oncomplete = () => { db.close(); resolve(); };
      };
    }), [store, id]);

    await moreButton(page).click();
    await page.getByRole('menuitem', { name: item }).click();
    await expect(page.getByRole('heading', { name: next, exact: true })).toBeVisible();
    expect(downloads).toBe(0);
  });
}
