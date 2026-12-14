// What sync needs from the database on the device (product spec sync.md, "Merge";
// data/database.js version 3): an upgrade from version 2 keeps the data, every delete
// of a song or setlist leaves a deletion mark, a save of the same id drops it, and a
// change time is always later than the stored one, also with the clock behind. Reset
// data forgetting the marks is a step of reset-data.spec.js. Sync itself comes with
// later tasks, so the test reaches the repositories and IndexedDB from the page.

import { test, expect } from '@playwright/test';
import { inStore } from '../stored.js';

// Relative to the app's address (Playwright's baseURL), resolved in the page.
const SONGS = 'src/data/song-repository.js';
const SETLISTS = 'src/data/setlist-repository.js';
// A time far ahead: as if the record was changed on a device whose clock is ahead,
// or this device's clock is behind now.
const FUTURE = '2099-01-01T00:00:00.000Z';
const later = (ms) => `2099-01-01T00:00:00.00${ms}Z`;
const fields = { title: 'My Song', artist: 'Me', key: 'Am', format: 'chordpro', notation: 'german', text: '[Am]la la', source: '', video: '' };
const times = { createdAt: FUTURE, updatedAt: FUTURE };
const songs = ['a', 'b', 'c'].map((id) => ({ id, ...fields, ...times }));
const setlists = [
  { id: 'gig', name: 'Gig', songIds: ['a'], ...times },
  { id: 'party', name: 'Party', songIds: [], ...times },
];

// Calls a function of a repository in the page and returns its result.
function call(page, url, name, ...args) {
  return page.evaluate(
    async ([module, fn, list]) => (await import(new URL(module, document.baseURI).href))[fn](...list).then((value) => value ?? null),
    [url, name, args],
  );
}

const marks = (page) => inStore(page, 'deleted', 'getAll');

test('deletion marks and change times', async ({ page }) => {
  // Rule: the data of version 2 keep their songs and setlists exactly and get empty
  // stores of deletion marks and of the sync base.
  await test.step('an upgrade from version 2 keeps the data', async () => {
    // A page of the app's site that does not start the app writes the old data.
    await page.goto('manifest.webmanifest');
    await page.evaluate(([songRecords, setlistRecords]) => new Promise((resolve, reject) => {
      const open = indexedDB.open('setlist', 2);
      open.onupgradeneeded = () => {
        const songStore = open.result.createObjectStore('songs', { keyPath: 'id' });
        const setlistStore = open.result.createObjectStore('setlists', { keyPath: 'id' });
        songRecords.forEach((record) => songStore.put(record));
        setlistRecords.forEach((record) => setlistStore.put(record));
      };
      open.onerror = () => reject(open.error);
      open.onsuccess = () => { open.result.close(); resolve(); };
    }), [songs, setlists]);

    await page.goto('./');
    await expect(page.getByText('3 songs')).toBeVisible();
    expect(await inStore(page, 'songs', 'getAll')).toEqual(songs);
    expect(await inStore(page, 'setlists', 'getAll')).toEqual(setlists);
    expect(await marks(page)).toEqual([]);
    expect(await inStore(page, 'syncBase', 'getAll')).toEqual([]);
    expect(await page.evaluate(async () => (await indexedDB.databases()).find((db) => db.name === 'setlist').version)).toBe(3);
  });

  // Rule: a new change time is later than the stored one (at least 1 ms), even when
  // the device's clock is behind.
  await test.step('a change time is later than the stored one', async () => {
    expect((await call(page, SONGS, 'updateSong', 'a', { ...fields, title: 'Edited' })).updatedAt).toBe(later(1));
    expect((await call(page, SONGS, 'setSongTranspose', 'b', 2)).updatedAt).toBe(later(1));
    expect((await call(page, SONGS, 'setSongNotation', 'c', 'international')).updatedAt).toBe(later(1));
    expect((await call(page, SETLISTS, 'renameSetlist', 'gig', 'Renamed')).updatedAt).toBe(later(1));
    await call(page, SETLISTS, 'setSongSetlists', 'b', ['party']);
    expect((await inStore(page, 'setlists', 'get', 'party')).updatedAt).toBe(later(1));
  });

  // Rules: a deleted song or setlist leaves a deletion mark, later than its last
  // change; deleting what is not stored leaves none; the setlists a song is taken out
  // of keep their time.
  await test.step('a delete leaves a deletion mark', async () => {
    await call(page, SONGS, 'deleteSong', 'a');
    await call(page, SETLISTS, 'deleteSetlist', 'party');
    await call(page, SONGS, 'deleteSong', 'no-such-song');
    expect(await marks(page)).toEqual([
      { kind: 'setlist', id: 'party', deletedAt: later(2) },
      { kind: 'song', id: 'a', deletedAt: later(2) },
    ]);
    expect(await inStore(page, 'setlists', 'get', 'gig')).toMatchObject({ songIds: [], updatedAt: later(1) });
  });

  // Rule: an id is a record or a deletion mark, never both. A song deleted in another
  // tab and saved again by an edit gets a time later than its mark, which is dropped.
  await test.step('saving a deleted song again drops its mark', async () => {
    expect((await call(page, SONGS, 'updateSong', 'a', { ...fields, title: 'Saved again' })).updatedAt).toBe(later(3));
    expect(await marks(page)).toEqual([{ kind: 'setlist', id: 'party', deletedAt: later(2) }]);
  });
});
