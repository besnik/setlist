// Import file… (product spec import-export.md: Choosing the file, Checking the file,
// Is it the same song?, Setlists of the file, Result, Saving fails): the file chooser
// (a file, or closed without one), every check message, the cases A, C and E,
// conflicts skipped, the file's setlists and their songs, damaged records of the file
// and of the device, the result and the screen shown again, and storage that is
// refused or full. The conflict question and its choices: import-conflicts.spec.js.

import { test, expect } from '@playwright/test';
import { inStore } from '../stored.js';

const moreButton = (page) => page.getByRole('button', { name: 'More' });
const message = (page, title) => page.getByRole('dialog', { name: title });
const focusedName = (page) => page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent);
const openDialogs = (page) => page.locator('dialog[open]').count();

const TIMES = { createdAt: '2026-09-01T08:00:00.000Z', updatedAt: '2026-09-02T08:00:00.000Z' };

/** A song record with all fields; `fields` change some of them. */
const song = (fields) => ({
  id: 'song', title: 'Song', artist: 'Artist', key: '', format: 'plain', notation: 'unknown', text: 'la la', ...TIMES, ...fields,
});

/** The text of a Setlist file with these songs and setlists. */
const setlistFile = ({ songs = [], setlists = [], ...rest } = {}) =>
  JSON.stringify({ app: 'setlist', fileVersion: 1, exportedAt: '2026-11-30T10:00:00.000Z', songs, setlists, ...rest });

/**
 * Chooses Import file… in the More menu and gives the file chooser a file.
 * @param {import('@playwright/test').Page} page
 * @param {string | Buffer} content
 */
async function importFile(page, content) {
  const choosing = page.waitForEvent('filechooser');
  await moreButton(page).click();
  await page.getByRole('menuitem', { name: 'Import file…' }).click();
  const chooser = await choosing;
  const buffer = typeof content === 'string' ? Buffer.from(content) : content;
  await chooser.setFiles({ name: 'songs.json', mimeType: 'application/json', buffer });
}

/** Expects the message with this title and lines, closes it, and expects the focus back on More. */
async function expectMessage(page, title, lines) {
  const shown = message(page, title);
  await expect(shown).toBeVisible();
  await expect(shown.locator('p')).toHaveText(lines);
  await shown.getByRole('button', { name: 'Close' }).click();
  await expect(shown).toBeHidden();
  await expect.poll(() => focusedName(page)).toBe('More');
}

/** The stored songs and setlists, sorted by id. */
async function stored(page) {
  const byId = (a, b) => (a.id < b.id ? -1 : 1);
  return {
    songs: (await inStore(page, 'songs', 'getAll')).sort(byId),
    setlists: (await inStore(page, 'setlists', 'getAll')).sort(byId),
  };
}

/** A stored sample song (the songs of a new install). */
async function storedSong(page, id) {
  return (await inStore(page, 'songs', 'getAll')).find((record) => record.id === id);
}

// Rule: Import file… opens the file chooser; closed without a file, nothing happens.
test('closing the file chooser without a file does nothing', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  const before = await stored(page);
  const choosing = page.waitForEvent('filechooser');
  await moreButton(page).click();
  await expect(page.getByRole('menuitem').first()).toHaveText('Import file…');
  await page.getByRole('menuitem', { name: 'Import file…' }).click();
  const chooser = await choosing;
  expect(chooser.isMultiple()).toBe(false);
  expect(await chooser.element().getAttribute('accept')).toBe('.json,application/json');
  // The browser's own event when the chooser closes without a file.
  await chooser.element().dispatchEvent('cancel');
  await expect(page.locator('input[type=file]')).toHaveCount(0);
  await page.waitForTimeout(200); // a message would come now
  expect(await openDialogs(page)).toBe(0);
  expect(await stored(page)).toEqual(before);
});

// Rule: a file that cannot be imported shows its message with Close; nothing is saved.
const TOO_MANY_SONGS = setlistFile({ songs: Array.from({ length: 5001 }, () => ({})) });
const TOO_MANY_SETLISTS = setlistFile({ setlists: Array.from({ length: 1001 }, () => ({})) });
for (const [name, content, text] of [
  ['larger than 20 MB', Buffer.alloc(21 * 1024 * 1024 + 1, ' '), 'The file is too big: 22 MB, at most 20 MB.'],
  ['not JSON', 'Amazing grace, how sweet the sound', 'This is not a Setlist file.'],
  ['JSON without the marker', JSON.stringify({ fileVersion: 1, songs: [], setlists: [] }), 'This is not a Setlist file.'],
  ['without the list of setlists', JSON.stringify({ app: 'setlist', fileVersion: 1, songs: [song()] }), 'This is not a Setlist file.'],
  ['of a newer file version', setlistFile({ fileVersion: 2 }), 'This file was made by a newer version of Setlist. Update the app, then import it again.'],
  ['with too many songs', TOO_MANY_SONGS, 'The file holds too many songs: 5001, at most 5000.'],
  ['with too many setlists', TOO_MANY_SETLISTS, 'The file holds too many setlists: 1001, at most 1000.'],
  ['with nothing usable', setlistFile({ songs: [{ id: 'x', title: '' }], setlists: [{ id: 'y' }] }), 'The file has no songs or setlists.'],
]) {
  test(`a file ${name} shows its message and saves nothing`, async ({ page }) => {
    await page.goto('./');
    await expect(page.getByText('7 songs')).toBeVisible();
    const before = await stored(page);
    await importFile(page, content);
    await expectMessage(page, 'Import file', [text]);
    expect(await stored(page)).toEqual(before);
    await expect(page.getByText('7 songs')).toBeVisible();
  });
}

// Rule: a file that cannot be read shows "Could not read the file."
test('a file that cannot be read shows a message', async ({ page }) => {
  await page.addInitScript(() => {
    Blob.prototype.text = () => Promise.reject(new DOMException('The file changed', 'NotReadableError'));
  });
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  await importFile(page, setlistFile({ songs: [song()] }));
  await expectMessage(page, 'Import file', ['Could not read the file.']);
  expect(await inStore(page, 'songs', 'getAll')).toHaveLength(7);
});

// Rules: cases A (same id and content), C (another id, same content) and E (new);
// a conflict (case B) is skipped (Skip in the question) and counted; damaged records of the file are left
// out and counted; the result shows, and after Close the Songs screen shows the new
// songs. An added song keeps its id and times from the file.
test('new songs are added, the same songs skipped, damaged ones left out', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  const grace = await storedSong(page, 'sample-amazing-grace');
  const greensleeves = await storedSong(page, 'sample-greensleeves');
  const saints = await storedSong(page, 'sample-when-the-saints');
  const added = song({ id: 'friend-1', title: 'From a friend', artist: 'Friend', key: 'G', format: 'chordpro', notation: 'german', text: '[G]la', source: 'a book', importedAt: '2026-08-30' });
  await importFile(page, setlistFile({
    songs: [
      { ...grace, createdAt: '2020-01-01T00:00:00.000Z', source: 'other' }, // A: times and source do not count
      { ...greensleeves, id: 'friends-greensleeves', text: `\r\n${greensleeves.text.replace(/\n/g, '\r\n')}  ` }, // C
      { ...saints, text: 'Other words' }, // B: a conflict, skipped
      added, // E
      { ...added, id: 'friend-2' }, // the same content as an earlier song of the file
      { id: 'broken', title: '   ', text: 'x', ...TIMES }, // damaged: empty title
      { ...added, id: 'friend-1', title: 'Twice' }, // damaged: its id came earlier
    ],
  }));
  await message(page, 'Some songs differ from yours').getByRole('button', { name: 'Skip' }).click();
  await expectMessage(page, 'Import done', [
    'Added: 1 song.',
    'Already on this device: 3 songs.',
    'Skipped: 1 song that differs, yours was kept.',
    'Left out: 2 damaged songs.',
  ]);

  await expect(page.getByText('8 songs')).toBeVisible();
  await expect(page.locator('.song-row', { hasText: 'From a friend' })).toBeVisible();
  const songs = await inStore(page, 'songs', 'getAll');
  expect(songs).toHaveLength(8);
  expect(songs.find((record) => record.id === 'friend-1')).toEqual(added);
  expect(await storedSong(page, 'sample-amazing-grace')).toEqual(grace);
  expect(await storedSong(page, 'sample-when-the-saints')).toEqual(saints);
});

// Rules: the setlists of the file — added, already there (the same name and songs; the
// same id and content: the device's own backup below), the same name with other songs added with " (2)", a
// conflict skipped (Skip in the question); each points to its songs wherever they ended up (an added song,
// the device's song for a song skipped as the same or as a conflict), songs that
// exist nowhere left out, a song twice keeps its first place. Started on the Setlists
// screen, which shows the new setlists after Close.
test('the setlists of the file point to their songs', async ({ page }) => {
  await page.goto('./#/setlists');
  await expect(page.getByText('1 setlist', { exact: true })).toBeVisible();
  const grace = await storedSong(page, 'sample-amazing-grace');
  const saints = await storedSong(page, 'sample-when-the-saints');
  const [sample] = await inStore(page, 'setlists', 'getAll');
  const added = song({ id: 'friend-1', title: 'From a friend' });
  const setlist = (fields) => ({ id: 'set', name: 'Set', songIds: [], ...TIMES, ...fields });
  await importFile(page, setlistFile({
    songs: [
      added, // E
      { ...grace, id: 'friends-grace' }, // C: the device's Amazing Grace
      { ...saints, text: 'Other words' }, // B: skipped, the device's song stays
    ],
    setlists: [
      setlist({ id: 'other-id', name: 'sample SETLIST', songIds: sample.songIds }), // the same name and songs: already
      setlist({ id: 'gig', name: 'Friday gig', songIds: ['friend-1', 'friends-grace', 'nowhere', 'sample-amazing-grace', 'sample-when-the-saints'] }),
      setlist({ id: 'second', name: 'Sample setlist', songIds: ['friend-1'] }), // the same name, other songs: " (2)"
      { ...sample, name: 'Renamed' }, // the same id, other content: a conflict, skipped
      setlist({ id: 'broken', name: '' }), // damaged
    ],
  }));
  await message(page, 'Some items differ from yours').getByRole('button', { name: 'Skip' }).click();
  await expectMessage(page, 'Import done', [
    'Added: 1 song, 2 setlists.',
    'Already on this device: 1 song, 1 setlist.',
    'Skipped: 1 song, 1 setlist that differ, yours were kept.',
    'Left out: 1 damaged setlist.',
  ]);

  await expect(page.getByText('3 setlists', { exact: true })).toBeVisible();
  await expect(page.locator('.setlist-row', { hasText: 'Friday gig' })).toBeVisible();
  await expect(page.locator('.setlist-row', { hasText: 'Sample setlist (2)' })).toBeVisible();
  const setlists = await inStore(page, 'setlists', 'getAll');
  expect(setlists.find((record) => record.id === 'gig')).toEqual(
    setlist({ id: 'gig', name: 'Friday gig', songIds: ['friend-1', 'sample-amazing-grace', 'sample-when-the-saints'] }),
  );
  expect(setlists.find((record) => record.id === 'second')).toEqual(setlist({ id: 'second', name: 'Sample setlist (2)', songIds: ['friend-1'] }));
  expect(setlists.find((record) => record.id === 'sample-setlist')).toEqual(sample);
});

// Rule: a damaged stored record is never changed: a record of the file with its id is
// added with a new random id, and the file's setlists point to the added song.
test('a damaged stored record keeps its id to itself', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  const damagedSong = { id: 'taken', title: 12, text: 'secret words' };
  const damagedSetlist = { id: 'taken-set', name: '' };
  await inStore(page, 'songs', 'put', [damagedSong]);
  await inStore(page, 'setlists', 'put', [damagedSetlist]);
  await page.reload();
  await expect(page.getByText('7 songs')).toBeVisible();

  await importFile(page, setlistFile({
    songs: [song({ id: 'taken', title: 'Good now' })],
    setlists: [{ id: 'taken-set', name: 'Good set', songIds: ['taken'], ...TIMES }],
  }));
  await expectMessage(page, 'Import done', ['Added: 1 song, 1 setlist.']);
  await expect(page.getByText('8 songs')).toBeVisible();

  const songs = await inStore(page, 'songs', 'getAll');
  expect(songs.find((record) => record.id === 'taken')).toEqual(damagedSong);
  const good = songs.find((record) => record.title === 'Good now');
  expect(good.id).toMatch(/^[0-9a-f-]{36}$/);
  const setlists = await inStore(page, 'setlists', 'getAll');
  expect(setlists.find((record) => record.id === 'taken-set')).toEqual(damagedSetlist);
  const goodSet = setlists.find((record) => record.name === 'Good set');
  expect(goodSet.id).toMatch(/^[0-9a-f-]{36}$/);
  expect(goodSet.songIds).toEqual([good.id]);
});

// Rule: a file with nothing new (the device's own backup): "Nothing to import".
test('importing the device own backup imports nothing', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  const before = await stored(page);
  await importFile(page, setlistFile(before));
  await expectMessage(page, 'Nothing to import', ['Already on this device: 7 songs, 1 setlist.']);
  expect(await stored(page)).toEqual(before);
});

// Rule: saving fails when the browser does not allow storage: nothing is saved, a
// message shows.
test('storage that is not allowed shows the save failure', async ({ page }) => {
  await page.addInitScript(() => {
    IDBFactory.prototype.open = () => { throw new DOMException('Storage is not allowed', 'SecurityError'); };
  });
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible(); // the sample songs, in memory
  await importFile(page, setlistFile({ songs: [song()] }));
  await expectMessage(page, 'Import file', ["Could not import. The device's storage is full or not available. Nothing was changed."]);
  await expect(page.getByText('7 songs')).toBeVisible();
});

// Rule: saving fails when storage is full: all of it or nothing — no song or setlist
// of the file is saved.
test('full storage saves nothing of the import', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  const before = await stored(page);
  // The second write of the import fails, as on a full device.
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    let writes = 0;
    IDBObjectStore.prototype.put = function full(...args) {
      writes += 1;
      if (writes === 2) throw new DOMException('The device is full', 'QuotaExceededError');
      return put.apply(this, args);
    };
  });
  await importFile(page, setlistFile({
    songs: [song({ id: 'one', title: 'One' }), song({ id: 'two', title: 'Two' })],
    setlists: [{ id: 'set', name: 'Set', songIds: ['one', 'two'], ...TIMES }],
  }));
  await expectMessage(page, 'Import file', ["Could not import. The device's storage is full or not available. Nothing was changed."]);
  expect(await stored(page)).toEqual(before);
  await expect(page.getByText('7 songs')).toBeVisible();
});
