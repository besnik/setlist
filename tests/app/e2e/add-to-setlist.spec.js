// Add to setlist from a song (product spec setlists.md: Add to setlist from a song; UX
// "Add to setlist (Song view)"): the button in the song header, before the song text;
// the question with a checkbox row per setlist (order, counts, the setlists with the
// song checked); Done adding at the end and removing, changing only the setlists whose
// box changed. The question with no setlists and a full setlist are unit tests
// (song-view.test.js, setlists.test.js).

import { test, expect } from '@playwright/test';

const later = { createdAt: '2099-01-01T09:00:00.000Z', updatedAt: '2099-01-01T09:00:00.000Z' }; // after the sample setlist's times
const SAMPLE = 'sample-setlist';
const SAMPLE_IDS = ['sample-amazing-grace', 'sample-greensleeves', 'sample-house-of-the-rising-sun', 'sample-when-the-saints'];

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

// Rules (Add to setlist from a song; UX): the button is in the song header, below
// the artist and the key, and before the song text and the source line; the question lists every setlist as on the Setlists screen (the
// last changed first) with its name and number of songs, the setlists with the song
// checked; Cancel and Done.
test('Add to setlist opens the question with the setlists', async ({ page }) => {
  const gig = { id: 'gig', name: 'Friday gig', songIds: ['sample-greensleeves', 'gone'], ...later };
  const party = { id: 'party', name: 'Party', songIds: ['sample-a-od-presova'], ...later };
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  const song = await inStore(page, 'songs', 'get', 'sample-greensleeves');
  await inStore(page, 'songs', 'put', [{ ...song, source: 'akordy.sk' }]);
  await openSong(page, 'Greensleeves', [gig, party]);
  const order = await page.evaluate(() => {
    const parts = ['.song-header__meta', '.song-actions', '.song-sheet', '.song-source'].map((selector) => document.querySelector(selector));
    return parts.every((part, i) => i === 0 || (parts[i - 1].compareDocumentPosition(part) & Node.DOCUMENT_POSITION_FOLLOWING));
  });
  expect(order).toBe(true);

  await addButton(page).click();
  await expect(question(page)).toBeVisible();
  await expect(rows(page).locator('.checkbox-row__name')).toHaveText(['Friday gig', 'Party', 'Sample setlist']);
  await expect(rows(page).locator('.checkbox-row__count')).toHaveText(['1 song', '1 song', '4 songs']);
  await expect(boxOf(page, 'Friday gig')).toBeChecked();
  await expect(boxOf(page, 'Party')).not.toBeChecked();
  await expect(boxOf(page, 'Sample setlist')).toBeChecked();
  await expect(question(page).getByRole('button')).toHaveText(['Cancel', 'Done']);

  // Rule (Add to setlist from a song): Done adds the song at the end of each newly
  // checked setlist and removes it from each unchecked one; a setlist whose box did not
  // change is not changed. (Cancel, an unchanged Done and the other ways of closing are
  // unit tests or covered once elsewhere.)
  await test.step('Done adds the song to checked setlists and removes it from unchecked ones', async () => {
    await boxOf(page, 'Party').check();
    await boxOf(page, 'Sample setlist').uncheck();
    await choose(page, 'Done').click();
    await expect(question(page)).toBeHidden();
    await expect(page.getByRole('heading', { name: 'Greensleeves' })).toBeVisible();

    const savedParty = await inStore(page, 'setlists', 'get', 'party');
    expect(savedParty.songIds).toEqual(['sample-a-od-presova', 'sample-greensleeves']);
    expect(savedParty.updatedAt).not.toBe(party.updatedAt);
    expect((await inStore(page, 'setlists', 'get', SAMPLE)).songIds).toEqual(SAMPLE_IDS.filter((id) => id !== 'sample-greensleeves'));
    expect(await inStore(page, 'setlists', 'get', 'gig')).toEqual(gig);

    await addButton(page).click(); // opened again, the question shows the saved state
    await expect(boxOf(page, 'Party')).toBeChecked();
    await expect(boxOf(page, 'Sample setlist')).not.toBeChecked();
    await expect(boxOf(page, 'Friday gig')).toBeChecked();
  });
});
