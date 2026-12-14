// What sync needs from the database on the device (product spec sync.md, "Merge" and
// "Reset data and samples"; data/database.js version 3): every delete of a song or
// setlist leaves a deletion mark, a save of the same id drops it, a change time is
// always later than the stored one (also with the clock behind), Reset data forgets
// the marks and the sync base, and an upgrade from version 2 keeps the data. Sync
// itself comes with later tasks, so the tests reach the repositories and IndexedDB
// from the page.

import { test, expect } from '@playwright/test';
import { inStore } from '../stored.js';

// Relative to the app's address (Playwright's baseURL), resolved in the page.
const SONGS = 'src/data/song-repository.js';
const SETLISTS = 'src/data/setlist-repository.js';
const LIBRARY = 'src/data/library-repository.js';
const SAMPLE_TIME = '2000-01-01T00:00:00.000Z';
// A time far ahead: as if the record was changed on a device whose clock is ahead,
// or this device's clock is behind now.
const FUTURE = '2099-01-01T00:00:00.000Z';
const ONE_MS_LATER = '2099-01-01T00:00:00.001Z';
const fields = { title: 'My Song', artist: 'Me', key: 'Am', format: 'chordpro', notation: 'german', text: '[Am]la la', source: '', video: '' };
const futureSong = { id: 'future-song', ...fields, createdAt: FUTURE, updatedAt: FUTURE };
const futureSetlist = { id: 'future-setlist', name: 'Future gig', songIds: ['future-song'], createdAt: FUTURE, updatedAt: FUTURE };

// Calls a function of a repository in the page and returns its result.
function call(page, url, name, ...args) {
  return page.evaluate(
    async ([module, fn, list]) => (await import(new URL(module, document.baseURI).href))[fn](...list).then((value) => value ?? null),
    [url, name, args],
  );
}

const marks = (page) => inStore(page, 'deleted', 'getAll');

// Opens the app on a new install: the sample data are stored.
async function start(page) {
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
}

// Rules: a deleted song or setlist leaves a deletion mark, later than its last change;
// deleting what is not stored leaves none; a deleted song is taken out of its
// setlists without changing their time.
test('a delete leaves a deletion mark', async ({ page }) => {
  await start(page);
  const startedAt = new Date().toISOString();
  await call(page, SONGS, 'deleteSong', 'sample-greensleeves');
  await call(page, SETLISTS, 'deleteSetlist', 'sample-setlist');
  await call(page, SONGS, 'deleteSong', 'no-such-song');
  await call(page, SETLISTS, 'deleteSetlist', 'no-such-setlist');

  const stored = await marks(page);
  expect(stored.map(({ kind, id }) => [kind, id])).toEqual([['setlist', 'sample-setlist'], ['song', 'sample-greensleeves']]);
  for (const mark of stored) expect(mark.deletedAt >= startedAt).toBe(true);
  expect(await inStore(page, 'songs', 'get', 'sample-greensleeves')).toBeUndefined();
});

// Rule: a new change time and a deletion mark are later than the stored time (at
// least 1 ms), even when the device's clock is behind.
test('a change time is later than the stored one, even with the clock behind', async ({ page }) => {
  await start(page);
  await inStore(page, 'songs', 'put', [futureSong, { ...futureSong, id: 'future-song-2' }, { ...futureSong, id: 'future-song-3' }]);
  await inStore(page, 'setlists', 'put', [futureSetlist, { ...futureSetlist, id: 'future-setlist-2' }]);

  expect((await call(page, SONGS, 'updateSong', 'future-song', { ...fields, title: 'Edited' })).updatedAt).toBe(ONE_MS_LATER);
  expect((await call(page, SONGS, 'setSongTranspose', 'future-song-2', 2)).updatedAt).toBe(ONE_MS_LATER);
  expect((await call(page, SONGS, 'setSongNotation', 'future-song-3', 'international')).updatedAt).toBe(ONE_MS_LATER);
  expect((await call(page, SETLISTS, 'renameSetlist', 'future-setlist', 'Renamed')).updatedAt).toBe(ONE_MS_LATER);
  await call(page, SETLISTS, 'setSongSetlists', 'future-song-2', ['future-setlist-2']);
  expect((await inStore(page, 'setlists', 'get', 'future-setlist-2')).updatedAt).toBe(ONE_MS_LATER);

  await inStore(page, 'songs', 'put', [futureSong]);
  await call(page, SONGS, 'deleteSong', 'future-song');
  expect(await inStore(page, 'deleted', 'get', ['song', 'future-song'])).toEqual({ kind: 'song', id: 'future-song', deletedAt: ONE_MS_LATER });
});

// Rule: an id is either a record or a deletion mark. A song deleted in another tab and
// saved again by an edit gets a time later than its mark, and the mark is dropped.
test('saving a deleted song again drops its mark', async ({ page }) => {
  await start(page);
  await inStore(page, 'songs', 'put', [futureSong]);
  await call(page, SONGS, 'deleteSong', 'future-song');
  const saved = await call(page, SONGS, 'updateSong', 'future-song', { ...fields, title: 'Saved again' });
  expect(saved.updatedAt).toBe('2099-01-01T00:00:00.002Z');
  expect(await marks(page)).toEqual([]);
  await page.reload();
  await expect(page.getByRole('link', { name: /Saved again/ })).toBeVisible();
});

// Rules: Reset data writes no deletion marks and forgets the stored ones and the sync
// base; the samples come back at the fixed old time.
test('Reset data forgets the marks and the sync base', async ({ page }) => {
  await start(page);
  await call(page, SONGS, 'deleteSong', 'sample-greensleeves');
  await inStore(page, 'syncBase', 'put', [{ kind: 'song', id: 'sample-amazing-grace', updatedAt: SAMPLE_TIME }]);
  expect(await marks(page)).toHaveLength(1);

  await call(page, LIBRARY, 'resetLibrary');
  expect(await marks(page)).toEqual([]);
  expect(await inStore(page, 'syncBase', 'getAll')).toEqual([]);
  expect(await inStore(page, 'songs', 'get', 'sample-greensleeves')).toMatchObject({ createdAt: SAMPLE_TIME, updatedAt: SAMPLE_TIME });
});

// Rule: the data of version 2 keep their songs and setlists exactly and get empty
// stores of deletion marks and of the sync base.
test('an upgrade from version 2 keeps the data', async ({ page }) => {
  const song = { ...futureSong, id: 'mine' };
  const setlist = { ...futureSetlist, id: 'my-gig', songIds: ['mine'] };
  // A page of the app's site that does not start the app writes the old data.
  await page.goto('manifest.webmanifest');
  await page.evaluate(([songRecord, setlistRecord]) => new Promise((resolve, reject) => {
    const open = indexedDB.open('setlist', 2);
    open.onupgradeneeded = () => {
      open.result.createObjectStore('songs', { keyPath: 'id' }).put(songRecord);
      open.result.createObjectStore('setlists', { keyPath: 'id' }).put(setlistRecord);
    };
    open.onerror = () => reject(open.error);
    open.onsuccess = () => { open.result.close(); resolve(); };
  }), [song, setlist]);

  await page.goto('./');
  await expect(page.getByText('1 song', { exact: true })).toBeVisible();
  expect(await inStore(page, 'songs', 'getAll')).toEqual([song]);
  expect(await inStore(page, 'setlists', 'getAll')).toEqual([setlist]);
  expect(await inStore(page, 'deleted', 'getAll')).toEqual([]);
  expect(await inStore(page, 'syncBase', 'getAll')).toEqual([]);
  expect(await page.evaluate(async () => (await indexedDB.databases()).find((db) => db.name === 'setlist').version)).toBe(3);
});
