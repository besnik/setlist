// Setlists saved on the device (product spec setlists.md: Saved on the device, Sample
// setlist, Deleting a song): the sample setlist is written on a new install only, an
// upgrade from the data of version 1 keeps the songs and adds no setlist, changes
// through the setlist repository survive a reload, a damaged setlist is left out and
// stays stored, without storage the sample setlist shows and a change fails, and a
// deleted song is gone from every setlist. The setlist screens come with later
// tasks, so the tests reach the repositories and IndexedDB from the page.

import { test, expect } from '@playwright/test';

const SETLISTS = '/setlist/app/src/data/setlist-repository.js';
const SONGS = '/setlist/app/src/data/song-repository.js';
const SAMPLE_IDS = ['sample-amazing-grace', 'sample-greensleeves', 'sample-house-of-the-rising-sun', 'sample-when-the-saints'];
const times = { createdAt: '2026-11-28T09:30:00.000Z', updatedAt: '2026-11-28T09:30:00.000Z' };

// Runs one request on a store of the app's database from the page, past the
// repositories: 'getAll', 'get' (key), 'delete' (key) or 'put' (a list of records).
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

// Calls a function of a repository in the page and returns its result, or the name
// of the error it rejected with as { failed: name }.
function call(page, url, name, ...args) {
  return page.evaluate(
    async ([module, fn, list]) => (await import(module))[fn](...list).then((value) => value ?? null, (error) => ({ failed: error.name })),
    [url, name, args],
  );
}

// Rule (Sample setlist): a new install saves the sample setlist with the sample
// songs, in order; once deleted it never comes back.
test('a new install gets the sample setlist, once', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  const [sample] = await inStore(page, 'setlists', 'getAll');
  expect(sample).toMatchObject({ id: 'sample-setlist', name: 'Sample setlist', songIds: SAMPLE_IDS });
  expect(sample.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  expect(sample.updatedAt).toBe(sample.createdAt);
  expect(await call(page, SETLISTS, 'listSetlists')).toEqual({ setlists: [sample], skipped: 0 });

  await call(page, SETLISTS, 'deleteSetlist', 'sample-setlist');
  await page.reload();
  await expect(page.getByText('7 songs')).toBeVisible();
  expect(await call(page, SETLISTS, 'listSetlists')).toEqual({ setlists: [], skipped: 0 });
  expect(await call(page, SETLISTS, 'getSetlist', 'sample-setlist')).toBeNull();
});

// Rule (Sample setlist): the data of an app from before setlists (database version 1,
// songs only) keep their songs exactly and get no sample setlist.
test('an upgrade from version 1 keeps the songs and adds no setlist', async ({ page }) => {
  const song = { id: 'mine', title: 'My Song', artist: 'Me', key: 'Am', text: 'Am\nla la', format: 'plain', notation: 'german', ...times };
  // A page of the app's site that does not start the app writes the old data.
  await page.goto('manifest.webmanifest');
  await page.evaluate((record) => new Promise((resolve, reject) => {
    const open = indexedDB.open('setlist', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('songs', { keyPath: 'id' }).put(record);
    open.onerror = () => reject(open.error);
    open.onsuccess = () => { open.result.close(); resolve(); };
  }), song);

  await page.goto('./');
  await expect(page.getByText('1 song', { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: /My Song/ })).toBeVisible();
  expect(await inStore(page, 'songs', 'getAll')).toEqual([song]);
  expect(await inStore(page, 'setlists', 'getAll')).toEqual([]);
  expect(await page.evaluate(async () => (await indexedDB.databases()).find((db) => db.name === 'setlist').version)).toBe(2);
});

// Rules (Saved on the device): a new setlist has a random id and its times; a rename
// and a change of its songs update the changed time, a change that changes nothing
// saves nothing; ids of songs that no longer exist are left out; a setlist deleted
// meanwhile is not saved again; all of it survives a reload.
test('changes through the setlist repository survive a reload', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  const added = await call(page, SETLISTS, 'addSetlist', 'Friday gig');
  expect(added.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  expect(added).toMatchObject({ name: 'Friday gig', songIds: [] });
  expect(added.updatedAt).toBe(added.createdAt);

  const same = await call(page, SETLISTS, 'renameSetlist', added.id, 'Friday gig');
  expect(same).toEqual(added);
  const renamed = await call(page, SETLISTS, 'renameSetlist', added.id, 'Saturday gig');
  expect(renamed.name).toBe('Saturday gig');
  expect(renamed.createdAt).toBe(added.createdAt);
  expect(renamed.updatedAt > added.updatedAt).toBe(true);

  const filled = await call(page, SETLISTS, 'setSetlistSongs', added.id, ['sample-greensleeves', 'no-such-song', 'sample-amazing-grace']);
  expect(filled.songIds).toEqual(['sample-greensleeves', 'sample-amazing-grace']);
  expect(await call(page, SETLISTS, 'setSetlistSongs', added.id, ['sample-greensleeves', 'sample-amazing-grace'])).toEqual(filled);
  // More than 500 songs or a song twice is a bug in the caller: refused, not saved.
  expect(await call(page, SETLISTS, 'setSetlistSongs', added.id, ['sample-greensleeves', 'sample-greensleeves'])).toEqual({ failed: 'TypeError' });
  expect(await call(page, SETLISTS, 'addSetlist', '')).toEqual({ failed: 'TypeError' });

  // Add to setlist: added at the end of the setlists checked, taken out of the others;
  // the unchanged ones keep their changed time.
  const sampleBefore = await call(page, SETLISTS, 'getSetlist', 'sample-setlist');
  expect(await call(page, SETLISTS, 'setSongSetlists', 'sample-a-od-presova', [added.id, 'sample-setlist'])).toBe(true);
  expect(await call(page, SETLISTS, 'setSongSetlists', 'sample-greensleeves', ['sample-setlist'])).toBe(true);
  expect(await call(page, SETLISTS, 'setSongSetlists', 'no-such-song', [added.id])).toBe(false);

  await page.reload();
  await expect(page.getByText('7 songs')).toBeVisible();
  const mine = await call(page, SETLISTS, 'getSetlist', added.id);
  expect(mine.songIds).toEqual(['sample-amazing-grace', 'sample-a-od-presova']);
  const sample = await call(page, SETLISTS, 'getSetlist', 'sample-setlist');
  expect(sample.songIds).toEqual([...SAMPLE_IDS, 'sample-a-od-presova']);
  expect(sample.updatedAt > sampleBefore.updatedAt).toBe(true);

  // Deleted meanwhile (e.g. in another tab): a change does not bring it back.
  await call(page, SETLISTS, 'deleteSetlist', added.id);
  expect(await call(page, SETLISTS, 'renameSetlist', added.id, 'Back again')).toBeNull();
  expect(await call(page, SETLISTS, 'setSetlistSongs', added.id, [])).toBeNull();
  expect(await inStore(page, 'setlists', 'get', added.id)).toBeUndefined();
});

// Rule (Saved on the device): a damaged setlist is left out (the callers get the
// number) and stays in storage untouched, also when a song in it is deleted or added
// to setlists.
test('a damaged setlist is left out and stays stored', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  const damaged = [
    { id: 'twice', name: 'Twice', songIds: ['sample-greensleeves', 'sample-greensleeves'], ...times },
    { id: 'long', name: 'x'.repeat(101), songIds: [], ...times },
    { id: 'typed', name: 12, songIds: 'sample-greensleeves', ...times },
    // The store's key is the id, so a missing id can only be stored as an empty one.
    { id: '', name: 'No id', songIds: [], ...times },
  ];
  await inStore(page, 'setlists', 'put', damaged);

  await test.step('the Setlists screen leaves them out and logs a warning without their content', async () => {
    const warnings = [];
    page.on('console', (message) => { if (message.type() === 'warning') warnings.push(message.text()); });
    await page.goto('./#/setlists');
    await expect(page.locator('.setlist-row')).toHaveCount(1);
    await expect.poll(() => warnings).toEqual(['[setlist] Damaged setlists in storage left out: 4']);
    expect(warnings.join(' ')).not.toContain('Twice');
  });

  const { setlists, skipped } = await call(page, SETLISTS, 'listSetlists');
  expect(setlists.map((setlist) => setlist.id)).toEqual(['sample-setlist']);
  expect(skipped).toBe(4);
  expect(await call(page, SETLISTS, 'getSetlist', 'twice')).toBeNull();
  expect(await call(page, SETLISTS, 'renameSetlist', 'twice', 'Fixed')).toEqual({ failed: 'TypeError' });

  await call(page, SONGS, 'deleteSong', 'sample-greensleeves');
  expect(await call(page, SETLISTS, 'setSongSetlists', 'sample-amazing-grace', ['twice', 'long'])).toBe(true);
  expect(await inStore(page, 'setlists', 'get', 'twice')).toEqual(damaged[0]);
  expect(await inStore(page, 'setlists', 'get', 'long')).toEqual(damaged[1]);
  expect(await inStore(page, 'setlists', 'get', 'typed')).toEqual(damaged[2]);
});

// Rule (Saved on the device): without storage the sample setlist shows and opens;
// every change fails with the failure's name.
test('without storage the sample setlist shows and a change fails', async ({ page }) => {
  await page.addInitScript(() => {
    IDBFactory.prototype.open = () => { throw new DOMException('Storage is not allowed', 'SecurityError'); };
  });
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  const { setlists, skipped } = await call(page, SETLISTS, 'listSetlists');
  expect(skipped).toBe(0);
  expect(setlists).toHaveLength(1);
  expect(setlists[0]).toMatchObject({ id: 'sample-setlist', name: 'Sample setlist', songIds: SAMPLE_IDS });
  expect(await call(page, SETLISTS, 'getSetlist', 'sample-setlist')).toMatchObject({ songIds: SAMPLE_IDS });

  const failed = { failed: 'StorageUnavailableError' };
  expect(await call(page, SETLISTS, 'addSetlist', 'Friday gig')).toEqual(failed);
  expect(await call(page, SETLISTS, 'renameSetlist', 'sample-setlist', 'Renamed')).toEqual(failed);
  expect(await call(page, SETLISTS, 'setSetlistSongs', 'sample-setlist', [])).toEqual(failed);
  expect(await call(page, SETLISTS, 'deleteSetlist', 'sample-setlist')).toEqual(failed);
  expect(await call(page, SETLISTS, 'setSongSetlists', 'sample-amazing-grace', [])).toEqual(failed);
});

// Rule (Deleting a song): a deleted song is gone from every setlist, the songs below
// it move up, and those setlists keep their changed time (not a change of them).
test('a deleted song is gone from every setlist', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  const other = await call(page, SETLISTS, 'addSetlist', 'Rehearsal');
  const filled = await call(page, SETLISTS, 'setSetlistSongs', other.id, ['sample-amazing-grace', 'sample-when-the-saints']);
  const sampleBefore = await call(page, SETLISTS, 'getSetlist', 'sample-setlist');

  // Deleted in the app: the edit form's Delete song.
  await page.getByRole('link', { name: /Amazing Grace/ }).click();
  await page.getByRole('link', { name: 'Edit song' }).click();
  await page.getByRole('button', { name: 'Delete song' }).click();
  await page.getByRole('dialog', { name: 'Delete “Amazing Grace”?' }).getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByText('6 songs')).toBeVisible();

  expect(await call(page, SETLISTS, 'getSetlist', other.id)).toEqual({ ...filled, songIds: ['sample-when-the-saints'] });
  expect(await call(page, SETLISTS, 'getSetlist', 'sample-setlist')).toEqual({ ...sampleBefore, songIds: SAMPLE_IDS.slice(1) });
  expect(await inStore(page, 'songs', 'get', 'sample-amazing-grace')).toBeUndefined();
});

// Rule (Add to setlist): all changes of one save are written or none. A write that
// fails in the middle (here the second setlist) leaves the setlists written before
// it in the same save as they were.
test('a failed change of several setlists saves none of them', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  const first = { id: 'a-first', name: 'First', songIds: [], ...times };
  const second = { id: 'b-second', name: 'Second', songIds: [], ...times };
  await inStore(page, 'setlists', 'put', [first, second]);
  // The second write of a setlist fails as with a full storage.
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    let writes = 0;
    IDBObjectStore.prototype.put = function (...args) {
      if (this.name === 'setlists' && ++writes === 2) throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
      return put.apply(this, args);
    };
  });

  const result = await call(page, SETLISTS, 'setSongSetlists', 'sample-greensleeves', ['a-first', 'b-second']);
  expect(result).toEqual({ failed: 'QuotaExceededError' });
  expect(await inStore(page, 'setlists', 'get', 'a-first')).toEqual(first);
  expect(await inStore(page, 'setlists', 'get', 'b-second')).toEqual(second);
});

// Rule (Add to setlist): a full setlist (500 songs that exist) does not get the song,
// the other setlists do; a setlist whose membership does not change is not written
// (its ids of deleted songs stay), and a setlist that changes drops them.
test('a full setlist does not get the song; only changed setlists are written', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  const songs = Array.from({ length: 500 }, (_, i) => ({
    id: `song-${i}`, title: `Song ${i}`, artist: '', key: '', text: '', format: 'plain', notation: 'international', ...times,
  }));
  await inStore(page, 'songs', 'put', songs);
  const full = { id: 'full', name: 'Full', songIds: songs.map((song) => song.id), ...times };
  const room = { id: 'room', name: 'Room', songIds: ['gone', 'song-1'], ...times };
  const kept = { id: 'kept', name: 'Kept', songIds: ['gone', 'sample-greensleeves'], ...times };
  await inStore(page, 'setlists', 'put', [full, room, kept]);

  expect(await call(page, SETLISTS, 'setSongSetlists', 'sample-greensleeves', ['full', 'room', 'kept'])).toBe(true);
  expect(await inStore(page, 'setlists', 'get', 'full')).toEqual(full);
  expect(await inStore(page, 'setlists', 'get', 'kept')).toEqual(kept);
  const changed = await inStore(page, 'setlists', 'get', 'room');
  expect(changed.songIds).toEqual(['song-1', 'sample-greensleeves']);
  expect(changed.updatedAt > times.updatedAt).toBe(true);
});
