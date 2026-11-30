// Add to setlist from a song (product spec setlists.md: Add to setlist from a song;
// Saved on the device — Save fails; UX "Add to setlist (Song view)"): the button in
// the song header, before the song text; the question with a checkbox row per setlist (order, counts,
// the setlists with the song checked); Done adding at the end and removing, changing
// only the setlists whose box changed; Cancel and Escape; no setlists; a full
// setlist; a song deleted in another tab; a failed Done; and a 320 px phone.

import { test, expect } from '@playwright/test';

const times = { createdAt: '2026-11-01T09:00:00.000Z', updatedAt: '2026-11-01T09:00:00.000Z' };
const later = { createdAt: '2099-01-01T09:00:00.000Z', updatedAt: '2099-01-01T09:00:00.000Z' }; // after the sample setlist's times
const SAMPLE = 'sample-setlist';
const SAMPLE_IDS = ['sample-amazing-grace', 'sample-greensleeves', 'sample-house-of-the-rising-sun', 'sample-when-the-saints'];
const FAILURE = "Could not save the change. The device's storage is full or not available.";

const question = (page) => page.getByRole('dialog', { name: 'Add to setlist' });
const addButton = (page) => page.getByRole('button', { name: 'Add to setlist' });
const rows = (page) => question(page).locator('.checkbox-row');
const boxOf = (page, name) => rows(page).filter({ has: page.locator('.checkbox-row__name', { hasText: name }) }).getByRole('checkbox');
const choose = (page, name) => question(page).getByRole('button', { name });

// Runs one request on a store of the app's database from the page: 'getAll', 'get'
// (key), 'delete' (key) or 'put' (a list of records).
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

// Opens the app once so the database exists (with the samples), puts these setlists
// in, then opens the song from the Songs screen.
async function openSong(page, title, setlists = []) {
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  if (setlists.length > 0) await inStore(page, 'setlists', 'put', setlists);
  await page.locator('.song-row', { hasText: title }).click();
  await expect(page.getByRole('heading', { name: title })).toBeVisible();
}

// Makes every later write of the page fail as with a full storage while `window.full` is true.
async function fillStorage(page) {
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    window.full = true;
    IDBObjectStore.prototype.put = function (...args) {
      if (window.full) throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
      return put.apply(this, args);
    };
  });
}

// Rules (Add to setlist from a song; UX): the button is in the song header, below
// the artist and the key, and before the song text and the source line; the question lists every setlist as on the Setlists screen (the
// last changed first) with its name and number of songs, the setlists with the song
// checked; Cancel and Done.
test('Add to setlist opens the question with the setlists', async ({ page }) => {
  const gig = { id: 'gig', name: 'Friday gig', songIds: ['sample-greensleeves', 'gone'], ...later };
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  const song = await inStore(page, 'songs', 'get', 'sample-greensleeves');
  await inStore(page, 'songs', 'put', [{ ...song, source: 'akordy.sk' }]);
  await openSong(page, 'Greensleeves', [gig]);
  const order = await page.evaluate(() => {
    const parts = ['.song-header__meta', '.song-actions', '.song-sheet', '.song-source'].map((selector) => document.querySelector(selector));
    return parts.every((part, i) => i === 0 || (parts[i - 1].compareDocumentPosition(part) & Node.DOCUMENT_POSITION_FOLLOWING));
  });
  expect(order).toBe(true);

  await addButton(page).click();
  await expect(question(page)).toBeVisible();
  await expect(rows(page).locator('.checkbox-row__name')).toHaveText(['Friday gig', 'Sample setlist']);
  await expect(rows(page).locator('.checkbox-row__count')).toHaveText(['1 song', '4 songs']);
  await expect(boxOf(page, 'Friday gig')).toBeChecked();
  await expect(boxOf(page, 'Sample setlist')).toBeChecked();
  await expect(question(page).getByRole('button')).toHaveText(['Cancel', 'Done']);
});

// Rule (Add to setlist from a song): Done adds the song at the end of each newly
// checked setlist and removes it from each unchecked one; the other songs keep their
// order; a setlist whose box did not change is not changed.
test('Done adds the song to checked setlists and removes it from unchecked ones', async ({ page }) => {
  const gig = { id: 'gig', name: 'Friday gig', songIds: ['sample-ticha-noc'], ...times };
  const party = { id: 'party', name: 'Party', songIds: ['sample-a-od-presova'], ...times };
  await openSong(page, 'Greensleeves', [gig, party]);
  const sampleBefore = await inStore(page, 'setlists', 'get', SAMPLE);

  await addButton(page).click();
  await boxOf(page, 'Friday gig').check();
  await boxOf(page, 'Sample setlist').uncheck();
  await choose(page, 'Done').click();
  await expect(question(page)).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Greensleeves' })).toBeVisible();

  const savedGig = await inStore(page, 'setlists', 'get', 'gig');
  expect(savedGig.songIds).toEqual(['sample-ticha-noc', 'sample-greensleeves']);
  expect(savedGig.updatedAt > times.updatedAt).toBe(true);
  const savedSample = await inStore(page, 'setlists', 'get', SAMPLE);
  expect(savedSample.songIds).toEqual(SAMPLE_IDS.filter((id) => id !== 'sample-greensleeves'));
  expect(savedSample.updatedAt >= sampleBefore.updatedAt).toBe(true);
  expect(await inStore(page, 'setlists', 'get', 'party')).toEqual(party);

  // Opened again, the question shows the saved state (the last changed first).
  await addButton(page).click();
  await expect(boxOf(page, 'Friday gig')).toBeChecked();
  await expect(boxOf(page, 'Sample setlist')).not.toBeChecked();
  await expect(boxOf(page, 'Party')).not.toBeChecked();
  // Friday gig and Sample setlist were changed in the same save: by name.
  await expect(rows(page).locator('.checkbox-row__name')).toHaveText(['Friday gig', 'Sample setlist', 'Party']);
  await expect(rows(page).locator('.checkbox-row__count')).toHaveText(['2 songs', '3 songs', '1 song']);
});

// Rule (Add to setlist from a song): Cancel, Escape and a tap outside close the
// question without changes; Escape does not close the Song view; Done with nothing
// changed saves nothing.
test('Cancel, Escape, a tap outside and an unchanged Done change nothing', async ({ page }) => {
  await openSong(page, 'Greensleeves');
  const before = await inStore(page, 'setlists', 'getAll');

  for (const close of [
    () => choose(page, 'Cancel').click(),
    () => page.keyboard.press('Escape'),
    () => page.mouse.click(5, 5),
  ]) {
    await addButton(page).click();
    await boxOf(page, 'Sample setlist').uncheck();
    await close();
    await expect(question(page)).toBeHidden();
    await expect(page.getByRole('heading', { name: 'Greensleeves' })).toBeVisible();
    expect(await inStore(page, 'setlists', 'getAll')).toEqual(before);
  }

  // Done with every box as it was saves nothing: the changed time stays.
  await addButton(page).click();
  await choose(page, 'Done').click();
  await expect(question(page)).toBeHidden();
  expect(await inStore(page, 'setlists', 'getAll')).toEqual(before);
});

// Rule (Add to setlist from a song): with no setlists, the question shows the hint
// and one button, Close.
test('with no setlists the question shows the hint and Close', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  await inStore(page, 'setlists', 'delete', SAMPLE);
  await page.locator('.song-row', { hasText: 'Greensleeves' }).click();

  await addButton(page).click();
  await expect(question(page)).toContainText('No setlists yet. Create one on the Setlists screen.');
  await expect(question(page).getByRole('button')).toHaveText(['Close']);
  await expect(question(page).getByRole('checkbox')).toHaveCount(0);
  await choose(page, 'Close').click();
  await expect(question(page)).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Greensleeves' })).toBeVisible();
});

// Rule (Add to setlist from a song): a setlist with 500 songs cannot get one more —
// its box is disabled and its line says so; a full setlist that has the song can
// still be unchecked.
test('a full setlist cannot be checked', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  const songs = Array.from({ length: 499 }, (_, i) => ({
    id: `song-${i}`, title: `Zz song ${i}`, artist: '', key: '', text: '', format: 'plain', notation: 'international', ...times,
  }));
  await inStore(page, 'songs', 'put', songs);
  const ids = songs.map((song) => song.id);
  const full = { id: 'full', name: 'Full', songIds: [...ids, 'sample-ticha-noc'], ...times };
  const fullWith = { id: 'full-with', name: 'Full with it', songIds: [...ids, 'sample-greensleeves'], ...times };
  await inStore(page, 'setlists', 'put', [full, fullWith]);
  await page.goto('./#/song/sample-greensleeves');

  await addButton(page).click();
  await expect(boxOf(page, 'Full with it')).toBeEnabled();
  await expect(boxOf(page, 'Full with it')).toBeChecked();
  await expect(rows(page).filter({ hasText: 'Full with it' }).locator('.checkbox-row__count')).toHaveText('500 songs');
  const fullRow = rows(page).filter({ has: page.locator('.checkbox-row__name', { hasText: /^Full$/ }) });
  await expect(fullRow.getByRole('checkbox')).toBeDisabled();
  await expect(fullRow.locator('.checkbox-row__count')).toHaveText('500 songs · full');
  await fullRow.click({ force: true });
  await expect(fullRow.getByRole('checkbox')).not.toBeChecked();
});

// Rule (Add to setlist from a song): given the song was deleted in another tab, Done
// changes no setlist and shows the Songs screen.
test('Done for a song deleted in another tab changes nothing and shows the Songs screen', async ({ page }) => {
  await openSong(page, 'Greensleeves');
  await addButton(page).click();
  await boxOf(page, 'Sample setlist').uncheck();
  await inStore(page, 'songs', 'delete', 'sample-greensleeves');
  const before = await inStore(page, 'setlists', 'getAll');

  await choose(page, 'Done').click();
  await expect(page.getByRole('heading', { name: 'Songs' })).toBeVisible();
  expect(await page.evaluate(() => location.hash)).toBe('');
  expect(await inStore(page, 'setlists', 'getAll')).toEqual(before);
});

// Rule (Saved on the device): a checked setlist deleted in another tab while the
// question is open does not come back; the other checked setlists are changed.
test('Done leaves out a setlist deleted in another tab', async ({ page }) => {
  await openSong(page, 'Greensleeves', [{ id: 'gig', name: 'Friday gig', songIds: [], ...times }]);
  await addButton(page).click();
  await boxOf(page, 'Friday gig').check();
  await boxOf(page, 'Sample setlist').uncheck();
  await inStore(page, 'setlists', 'delete', 'gig');

  await choose(page, 'Done').click();
  await expect(question(page)).toBeHidden();
  expect(await inStore(page, 'setlists', 'get', 'gig')).toBeUndefined();
  expect((await inStore(page, 'setlists', 'get', SAMPLE)).songIds).toEqual(SAMPLE_IDS.filter((id) => id !== 'sample-greensleeves'));
});

// Rule (Save fails): a failed Done keeps the question open with its boxes as they
// were and the message inside it; a later Done saves.
test('a failed Done keeps the question open with the message', async ({ page }) => {
  await openSong(page, 'Greensleeves', [{ id: 'gig', name: 'Friday gig', songIds: [], ...times }]);
  await addButton(page).click();
  await boxOf(page, 'Friday gig').check();
  await fillStorage(page);

  await choose(page, 'Done').click();
  await expect(question(page).getByRole('alert')).toHaveText(FAILURE);
  await expect(question(page)).toBeVisible();
  await expect(boxOf(page, 'Friday gig')).toBeChecked();
  expect((await inStore(page, 'setlists', 'get', 'gig')).songIds).toEqual([]);

  await page.evaluate(() => { window.full = false; });
  await choose(page, 'Done').click();
  await expect(question(page)).toBeHidden();
  expect((await inStore(page, 'setlists', 'get', 'gig')).songIds).toEqual(['sample-greensleeves']);

  // Opened again, the message is gone.
  await addButton(page).click();
  await expect(question(page).getByRole('alert')).toHaveCount(0);
});

// UX (Add to setlist): on a 320 px phone the page and the question never scroll sideways;
// a long name ends with an ellipsis.
test('Add to setlist fits a 320 px phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await openSong(page, 'Greensleeves', [{ id: 'long', name: 'W'.repeat(100), songIds: [], ...later }]);
  await addButton(page).scrollIntoViewIfNeeded();
  const button = await addButton(page).boundingBox();
  expect(button.x + button.width).toBeLessThanOrEqual(320);
  await addButton(page).click();
  await expect(question(page)).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBe(0);
  const name = rows(page).first().locator('.checkbox-row__name');
  expect(await name.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
  const box = await question(page).boundingBox();
  expect(box.x + box.width).toBeLessThanOrEqual(320);
});
