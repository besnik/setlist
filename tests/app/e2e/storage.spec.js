// Songs saved on the device (product spec songs.md, "Manage songs (M5)", Saved on the
// device; ADR P-0009): the sample songs are written only on the very first start, a
// write through the song repository survives a reload, a damaged record is left out
// and logged without its content, and without storage the sample songs show and a
// write fails with its name. The screens to add, edit and delete come with later
// tasks, so the tests reach the repository and IndexedDB from the page.

import { test, expect } from '@playwright/test';

const REPOSITORY = '/setlist/app/src/data/song-repository.js';
const rowTitles = (page) => page.locator('.song-row__title').allTextContents();

// Runs one request on the app's store of songs from the page, past the repository:
// 'getAll', 'get' (key), 'delete' (key) or 'put' (a list of records).
function inDatabase(page, operation, argument) {
  return page.evaluate(
    ([op, arg]) => new Promise((resolve, reject) => {
      const open = indexedDB.open('setlist');
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const db = open.result;
        const transaction = db.transaction('songs', 'readwrite');
        const store = transaction.objectStore('songs');
        const request = op === 'put' ? arg.map((record) => store.put(record)).at(-1) : store[op](arg);
        transaction.oncomplete = () => { db.close(); resolve(request.result); };
        transaction.onabort = () => reject(transaction.error);
      };
    }),
    [operation, argument],
  );
}

const fields = { title: 'My Song', artist: 'Me', key: 'Am', format: 'chordpro', notation: 'german', text: '[Am]la la', source: '', video: '' };

// Rule: the sample songs are saved on the very first start only; a deleted one never comes back.
test('the sample songs are written once and stay deleted', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  const stored = await inDatabase(page, 'getAll');
  expect(stored).toHaveLength(7);
  for (const song of stored) {
    expect(song.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(song.updatedAt).toBe(song.createdAt);
  }

  await inDatabase(page, 'delete', 'sample-greensleeves');
  await page.reload();
  await expect(page.getByText('6 songs')).toBeVisible();
  expect(await rowTitles(page)).not.toContain('Greensleeves');
});

// Rules: songs added, edited and deleted are exactly as left after a reload; a new
// song has a random id and its times; an edit keeps the added time; a song deleted
// elsewhere is saved again by an edit.
test('writes through the repository survive a reload', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  const added = await page.evaluate(async ([url, song]) => (await import(url)).addSong(song), [REPOSITORY, fields]);
  expect(added.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  expect(added.updatedAt).toBe(added.createdAt);
  expect(added).not.toHaveProperty('source');

  await page.reload();
  await expect(page.getByText('8 songs')).toBeVisible();
  await page.getByRole('link', { name: /My Song/ }).click();
  await expect(page.getByRole('heading', { name: 'My Song' })).toBeVisible();

  const edited = await page.evaluate(async ([url, id, song]) => {
    const repository = await import(url);
    await repository.deleteSong('sample-amazing-grace');
    return repository.updateSong(id, { ...song, title: 'My Song, edited', source: 'akordy.sk' });
  }, [REPOSITORY, added.id, fields]);
  expect(edited.createdAt).toBe(added.createdAt);
  expect(edited.updatedAt >= added.updatedAt).toBe(true);
  expect(edited.source).toBe('akordy.sk');

  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  expect(await rowTitles(page)).toContain('My Song, edited');
  expect(await rowTitles(page)).not.toContain('Amazing Grace');

  // Deleted meanwhile (e.g. in another tab): the edit saves it again.
  await page.evaluate(async ([url, id, song]) => {
    const repository = await import(url);
    await repository.deleteSong(id);
    await repository.updateSong(id, { ...song, title: 'Saved again' });
  }, [REPOSITORY, added.id, fields]);
  await page.reload();
  expect(await rowTitles(page)).toContain('Saved again');
});

// Rule: a damaged stored song is left out and stays in storage untouched; a warning
// without its content is logged. A song with only an unknown notation is shown.
test('a damaged record is left out and logged without its content', async ({ page }) => {
  const warnings = [];
  page.on('console', (message) => { if (message.type() === 'warning') warnings.push(message.text()); });
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  const times = { createdAt: '2026-11-28T09:30:00.000Z', updatedAt: '2026-11-28T09:30:00.000Z' };
  await inDatabase(page, 'put', [
    { id: 'damaged', title: 12, artist: '', key: '', text: 'secret words', format: 'plain', notation: 'german', ...times },
    { id: 'odd', title: 'Odd notation', artist: '', key: '', text: '', format: 'tabs', notation: 'czech', ...times },
  ]);

  await page.reload();
  await expect(page.getByText('8 songs')).toBeVisible();
  expect(await rowTitles(page)).toContain('Odd notation');
  await expect.poll(() => warnings).toEqual(['[setlist] Damaged songs in storage left out: 1']);
  expect(warnings.join(' ')).not.toContain('secret');
  expect(await inDatabase(page, 'get', 'damaged')).toMatchObject({ title: 12, text: 'secret words' });

  await page.goto('./#/song/damaged');
  await expect(page).toHaveURL(/\/app\/$/);
});

// Rule: given the browser does not allow storage, the Songs screen shows the sample
// songs and reading works; a save fails (its error name reaches the caller).
test('without storage the sample songs show and a save fails', async ({ page }) => {
  await page.addInitScript(() => {
    IDBFactory.prototype.open = () => { throw new DOMException('Storage is not allowed', 'SecurityError'); };
  });
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  await page.getByRole('link', { name: /Amazing Grace/ }).click();
  await expect(page.getByRole('heading', { name: 'Amazing Grace' })).toBeVisible();

  const failure = await page.evaluate(async ([url, song]) => (await import(url)).addSong(song).then(() => 'saved', (error) => error.name), [REPOSITORY, fields]);
  expect(failure).toBe('StorageUnavailableError');
});
