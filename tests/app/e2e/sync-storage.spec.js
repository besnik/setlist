// What sync needs from the database on the device (product spec sync.md, "Merge";
// data/database.js version 3): an upgrade from version 2 keeps the data, every delete
// of a song or setlist leaves a deletion mark, a save of the same id drops it, and a
// change time is always later than the stored one, also with the clock behind, also
// for an import under a deletion mark. Reset data forgetting the marks is a step of
// reset-data.spec.js. The sync flow itself is sync.spec.js; this test reaches the
// repositories and IndexedDB from the page, because IndexedDB cannot be unit-tested in Node.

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

  // Rule (sync.md, "Other features with sync"): a song an import saves under the id
  // of a deletion mark gets a change time later than the mark, so the next sync keeps
  // it; the mark is dropped. A song added under an id without a mark keeps its times.
  await test.step('an import under a deletion mark gets a later change time', async () => {
    await call(page, SONGS, 'deleteSong', 'b');
    expect(await marks(page)).toContainEqual({ kind: 'song', id: 'b', deletedAt: later(2) });
    const file = [{ ...songs[1], title: 'Imported' }, { ...songs[1], id: 'new', title: 'Also imported' }];
    await page.evaluate(async ([records]) => {
      const { readLibraryFile, writeLibraryFile } = await import(new URL('src/domain/library-file.js', document.baseURI).href);
      const { saveImport } = await import(new URL('src/data/library-repository.js', document.baseURI).href);
      const read = readLibraryFile(writeLibraryFile({ songs: records, setlists: [] }, new Date().toISOString()));
      await saveImport(read.file, 'skip');
    }, [file]);
    expect(await inStore(page, 'songs', 'get', 'b')).toMatchObject({ title: 'Imported', createdAt: FUTURE, updatedAt: later(3) });
    expect(await inStore(page, 'songs', 'get', 'new')).toMatchObject({ createdAt: FUTURE, updatedAt: FUTURE });
    expect(await marks(page)).toEqual([{ kind: 'setlist', id: 'party', deletedAt: later(2) }]);
  });
});

// The save of a sync (library-repository.js, applySync): all of it in one transaction,
// marks with the cloud's time, a record that beats a mark drops it, the base replaced,
// nothing saved when the device changed since the read, never a write over a damaged
// record, play mode forgets deleted setlists, and a sync that received nothing is no
// change for the backup reminder.
test('the save of a sync', async ({ page }) => {
  const LIBRARY = 'src/data/library-repository.js';
  const T = '2026-12-14T10:00:00.000Z';
  await page.goto('./');
  await expect(page.getByText(/songs?$/).first()).toBeVisible();
  for (const store of ['songs', 'setlists']) await inStore(page, store, 'clear');
  await inStore(page, 'songs', 'put', [songs[0], songs[1], { id: 'bad', title: 42 }]);
  await inStore(page, 'setlists', 'put', [setlists[0]]);
  await page.evaluate((at) => localStorage.setItem('setlist.resume', JSON.stringify([{ setlistId: 'gig', songId: 'a', at }])), Date.now());

  const input = await call(page, LIBRARY, 'readSyncInput');
  expect(input.device.songs.map((song) => song.id)).toEqual(['a', 'b']);
  expect(input.device.damaged).toEqual({ songs: ['bad'], setlists: [] });
  expect(input.base).toEqual([]);

  const nothing = { songs: [], setlists: [], deleted: [] };
  const base = [{ kind: 'song', id: 'a', updatedAt: T }];
  const result = (device, received) => ({ device: { ...nothing, ...device }, cloud: null, base, received, sent: 0 });

  await test.step('nothing is saved when the device changed since the read', async () => {
    await inStore(page, 'songs', 'put', [{ ...songs[2] }]);
    expect(await call(page, LIBRARY, 'applySync', result({ deleted: [{ kind: 'song', id: 'a', deletedAt: T }] }, 1), input)).toBe(false);
    expect(await inStore(page, 'songs', 'getAllKeys')).toEqual(['a', 'b', 'bad', 'c']);
    expect(await marks(page)).toEqual([]);
  });

  await test.step('a write over a damaged record saves nothing', async () => {
    const fresh = await call(page, LIBRARY, 'readSyncInput');
    const over = result({ songs: [{ ...songs[0], id: 'bad' }], deleted: [{ kind: 'song', id: 'b', deletedAt: T }] }, 1);
    await expect(call(page, LIBRARY, 'applySync', over, fresh)).rejects.toThrow(/damaged/);
    expect(await inStore(page, 'songs', 'getAllKeys')).toEqual(['a', 'b', 'bad', 'c']);
  });

  await test.step('records, marks and the base are saved together', async () => {
    const fresh = await call(page, LIBRARY, 'readSyncInput');
    await page.evaluate(() => localStorage.removeItem('setlist.backup'));
    const saved = result({
      songs: [{ ...songs[0], title: 'From the cloud', updatedAt: T }],
      deleted: [{ kind: 'song', id: 'b', deletedAt: T }, { kind: 'setlist', id: 'gig', deletedAt: T }, { kind: 'song', id: 'never', deletedAt: T }],
    }, 3);
    expect(await call(page, LIBRARY, 'applySync', saved, fresh)).toBe(true);
    expect(await inStore(page, 'songs', 'get', 'a')).toMatchObject({ title: 'From the cloud', updatedAt: T });
    expect(await inStore(page, 'songs', 'getAllKeys')).toEqual(['a', 'bad', 'c']);
    expect(await inStore(page, 'setlists', 'getAllKeys')).toEqual([]);
    expect(await marks(page)).toEqual([
      { kind: 'setlist', id: 'gig', deletedAt: T },
      { kind: 'song', id: 'b', deletedAt: T },
      { kind: 'song', id: 'never', deletedAt: T },
    ]);
    expect(await inStore(page, 'syncBase', 'getAll')).toEqual(base);
    expect(await page.evaluate(() => localStorage.getItem('setlist.resume'))).toBe('[]');
    expect(await page.evaluate(() => localStorage.getItem('setlist.backup'))).not.toBeNull();
  });

  await test.step('a record older than its mark drops it; nothing received is no change', async () => {
    const fresh = await call(page, LIBRARY, 'readSyncInput');
    await page.evaluate(() => localStorage.removeItem('setlist.backup'));
    const old = { ...songs[1], createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' };
    expect(await call(page, LIBRARY, 'applySync', result({ songs: [old] }, 0), fresh)).toBe(true);
    expect(await inStore(page, 'songs', 'get', 'b')).toEqual(old);
    expect((await marks(page)).map((mark) => mark.id)).toEqual(['gig', 'never']);
    expect(await page.evaluate(() => localStorage.getItem('setlist.backup'))).toBeNull();
  });
});
