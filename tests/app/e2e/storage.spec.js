// Songs saved on the device (product spec songs.md, "Manage songs (M005)", Saved on the
// device; ADR P-0009): the sample songs are written only on the very first start, a
// write through the song repository survives a reload, a damaged record is left out
// and logged without its content, and without storage the sample songs show and a
// write fails with its name. The screens to add, edit and delete come with later
// tasks, so the tests reach the repository and IndexedDB from the page.

import { test, expect } from '@playwright/test';
import { inStore } from '../stored.js';

// Relative to the app's address (Playwright's baseURL), resolved in the page.
const REPOSITORY = 'src/data/song-repository.js';
const rowTitles = (page) => page.locator('.song-row__title').allTextContents();

const fields = { title: 'My Song', artist: 'Me', key: 'Am', format: 'chordpro', notation: 'german', text: '[Am]la la', tags: [], privateNote: '', source: '', video: '' };

// Rules: the sample songs are saved on the very first start only, added and edited at
// the fixed old time (sync.md, "Reset data and samples"); a deleted one never comes back.
test('the sample songs are written once and stay deleted', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('11 songs')).toBeVisible();
  const stored = await inStore(page, 'songs', 'getAll');
  expect(stored).toHaveLength(11);
  for (const song of stored) {
    expect(song.createdAt).toBe('2000-01-01T00:00:00.000Z');
    expect(song.updatedAt).toBe(song.createdAt);
  }

  await inStore(page, 'songs', 'delete', 'sample-greensleeves');
  await page.reload();
  await expect(page.getByText('10 songs')).toBeVisible();
  expect(await rowTitles(page)).not.toContain('Greensleeves');
});

// Rules: songs added, edited and deleted are exactly as left after a reload; a new
// song has a random id and its times; an edit keeps the added time; a song deleted
// elsewhere is saved again by an edit.
test('writes through the repository survive a reload', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('11 songs')).toBeVisible();
  const added = await page.evaluate(async ([url, song]) => (await import(new URL(url, document.baseURI).href)).addSong(song), [REPOSITORY, fields]);
  expect(added.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  expect(added.updatedAt).toBe(added.createdAt);
  expect(added).not.toHaveProperty('source');

  await page.reload();
  await expect(page.getByText('12 songs')).toBeVisible();
  await page.getByRole('link', { name: /My Song/ }).click();
  await expect(page.getByRole('heading', { name: 'My Song' })).toBeVisible();

  const edited = await page.evaluate(async ([url, id, song]) => {
    const repository = await import(new URL(url, document.baseURI).href);
    await repository.deleteSong('sample-amazing-grace');
    return repository.updateSong(id, { ...song, title: 'My Song, edited', source: 'akordy.sk' });
  }, [REPOSITORY, added.id, fields]);
  expect(edited.createdAt).toBe(added.createdAt);
  expect(edited.updatedAt >= added.updatedAt).toBe(true);
  expect(edited.source).toBe('akordy.sk');

  await page.goto('./');
  await expect(page.getByText('11 songs')).toBeVisible();
  expect(await rowTitles(page)).toContain('My Song, edited');
  expect(await rowTitles(page)).not.toContain('Amazing Grace');

  // Deleted meanwhile (e.g. in another tab): the edit saves it again.
  await page.evaluate(async ([url, id, song]) => {
    const repository = await import(new URL(url, document.baseURI).href);
    await repository.deleteSong(id);
    await repository.updateSong(id, { ...song, title: 'Saved again' });
  }, [REPOSITORY, added.id, fields]);
  await page.reload();
  expect(await rowTitles(page)).toContain('Saved again');
});

// Rule: a damaged stored song is left out and stays in storage untouched; a warning
// without its content is logged. A song with only an unknown notation is shown.
test('a damaged record is left out and logged without its content', async ({ page, baseURL }) => {
  const warnings = [];
  page.on('console', (message) => { if (message.type() === 'warning') warnings.push(message.text()); });
  await page.goto('./');
  await expect(page.getByText('11 songs')).toBeVisible();
  const times = { createdAt: '2026-11-28T09:30:00.000Z', updatedAt: '2026-11-28T09:30:00.000Z' };
  await inStore(page, 'songs', 'put', [
    { id: 'damaged', title: 12, artist: '', key: '', text: 'secret words', format: 'plain', notation: 'german', ...times },
    { id: 'odd', title: 'Odd notation', artist: '', key: '', text: '', format: 'tabs', notation: 'czech', ...times },
  ]);

  await page.reload();
  await expect(page.getByText('12 songs')).toBeVisible();
  expect(await rowTitles(page)).toContain('Odd notation');
  await expect.poll(() => warnings).toEqual(['[setlist] Damaged songs in storage left out: 1']);
  expect(warnings.join(' ')).not.toContain('secret');
  expect(await inStore(page, 'songs', 'get', 'damaged')).toMatchObject({ title: 12, text: 'secret words' });

  await page.goto('./#/song/damaged');
  await expect(page).toHaveURL(baseURL);
});

// Rule: given the browser does not allow storage, the Songs screen shows the sample
// songs and reading works; a save fails (its error name reaches the caller).
test('without storage the sample songs show and a save fails', async ({ page }) => {
  await page.addInitScript(() => {
    IDBFactory.prototype.open = () => { throw new DOMException('Storage is not allowed', 'SecurityError'); };
  });
  await page.goto('./');
  await expect(page.getByText('11 songs')).toBeVisible();
  await page.getByRole('link', { name: /Amazing Grace/ }).click();
  await expect(page.getByRole('heading', { name: 'Amazing Grace' })).toBeVisible();

  const failure = await page.evaluate(async ([url, song]) => (await import(new URL(url, document.baseURI).href)).addSong(song).then(() => 'saved', (error) => error.name), [REPOSITORY, fields]);
  expect(failure).toBe('StorageUnavailableError');
});
