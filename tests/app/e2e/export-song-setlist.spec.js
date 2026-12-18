// Export a song and a setlist (product spec import-export.md: The More menu, File
// names, Export a song, Export a setlist): the More button of the Setlist screen and of
// the Song view, the files (names, content, the setlist's order, missing songs left
// out, nothing changed), no More button in play mode. The menu component and sharing:
// backup; an empty setlist: library-file and setlists unit tests.

import { readFile } from 'node:fs/promises';
import { test, expect } from '@playwright/test';
import { inStore } from '../stored.js';

const moreButton = (page) => page.getByRole('button', { name: 'More' });
const openDialogs = (page) => page.locator('dialog[open]').count();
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

// Rules: Export setlist writes the setlist and its songs in the setlist's order, a
// song that no longer exists left out of both; the file is named after the setlist
// (made safe); the export changes nothing. (No space in the name: WebKit names such a
// download with '_' in place of a space; the names are unit-tested in export-file-names.)
test('Export setlist downloads the setlist with its songs in its order', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('11 songs')).toBeVisible();
  await inStore(page, 'songs', 'put', [{ id: 'mine', title: 'Mine', artist: 'Me', key: 'Am', text: 'la', ...times }]);
  await inStore(page, 'setlists', 'put', [
    { id: 'gig', name: 'Friday:gig/2', songIds: ['sample-greensleeves', 'gone', 'mine'], ...times },
  ]);
  const stored = { songs: await inStore(page, 'songs', 'getAll'), setlists: await inStore(page, 'setlists', 'getAll') };
  await page.goto('./#/setlist/gig');
  await expect(page.getByText('2 songs')).toBeVisible();

  const { name, file } = await download(page, 'Export setlist');
  expect(name).toBe('Friday-gig-2.json');
  expect(file).toMatchObject({ app: 'setlist', jsonVersion: 1 });
  expect(file.songs.map((song) => song.id)).toEqual(['sample-greensleeves', 'mine']);
  expect(file.songs[1]).toMatchObject({ id: 'mine', title: 'Mine', artist: 'Me', key: 'Am', text: 'la', ...times });
  expect(file.setlists).toEqual([{ id: 'gig', name: 'Friday:gig/2', songIds: ['sample-greensleeves', 'mine'], ...times }]);

  expect(await inStore(page, 'songs', 'getAll')).toEqual(stored.songs);
  expect(await inStore(page, 'setlists', 'getAll')).toEqual(stored.setlists);
  await expect(page.getByRole('heading', { name: 'Friday:gig/2' })).toBeVisible();
  await expect(moreButton(page)).toBeFocused();
  expect(await openDialogs(page)).toBe(0);
});

// Rules: Export song writes the song alone, named after its title; the Song view
// stays. Play mode has no More button. (A title with accents keeps them: a unit test of
// domain/export-file-names.js; Chromium names such a download "download" only when the
// system has no UTF-8 locale, as in some containers.)
test('Export song downloads the song; play mode has no More button', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('11 songs')).toBeVisible();
  const [stored] = (await inStore(page, 'songs', 'getAll')).filter((song) => song.id === 'sample-greensleeves');
  await page.goto('./#/song/sample-greensleeves');
  await expect(page.getByRole('heading', { name: 'Greensleeves' })).toBeVisible();

  const { name, file } = await download(page, 'Export song');
  expect(name).toBe('Greensleeves.json');
  expect(file).toMatchObject({ app: 'setlist', jsonVersion: 1, setlists: [] });
  expect(file.songs).toEqual([stored]);
  await expect(page.getByRole('heading', { name: 'Greensleeves' })).toBeVisible();
  await expect(moreButton(page)).toBeFocused();

  await page.goto('./#/play/setlist/sample-setlist/sample-greensleeves');
  await expect(page.locator('.song-sheet')).toBeVisible();
  await expect(moreButton(page)).toHaveCount(0);
});
