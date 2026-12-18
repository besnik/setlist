// Song tags in storage (product spec songs.md, "Song tags", M203; data/database.js
// version 4): an upgrade from version 3 keeps every record as it is (a song without
// tags has none), a stored song keeps its tags, and a new install has the tagged
// sample songs. The rules of a tag are unit tests (song-tags.test.js,
// song-fields.test.js); an edit that keeps the tags is in edit-song.spec.js.

import { test, expect } from '@playwright/test';
import { inStore, seedDatabase, storedVersion } from '../stored.js';

const times = { createdAt: '2026-11-28T09:30:00.000Z', updatedAt: '2026-11-29T10:00:00.000Z' };
const song = (id, changes = {}) => ({ id, title: `Song ${id}`, artist: 'Me', key: 'Am', text: 'Am\nla la', format: 'plain', notation: 'german', ...times, ...changes });

// Rule (ARCHITECTURE.md, "Stored data and dbVersion"): the data of version 3 keep
// their songs, setlists, deletion marks and sync base exactly.
test('an upgrade from version 3 keeps the data', async ({ page }) => {
  const songs = [song('a'), song('b', { source: 'akordy.sk', transpose: 2 })];
  const setlists = [{ id: 'gig', name: 'Gig', songIds: ['b', 'a'], ...times }];
  const deleted = [{ kind: 'song', id: 'gone', deletedAt: times.updatedAt }];
  const syncBase = [{ kind: 'song', id: 'a', updatedAt: times.updatedAt }];
  await seedDatabase(page, 3, { songs, setlists, deleted, syncBase });

  await page.goto('./');
  await expect(page.getByText('2 songs')).toBeVisible();
  expect(await storedVersion(page)).toBe(4);
  expect(await inStore(page, 'songs', 'getAll')).toEqual(songs);
  expect(await inStore(page, 'setlists', 'getAll')).toEqual(setlists);
  expect(await inStore(page, 'deleted', 'getAll')).toEqual(deleted);
  expect(await inStore(page, 'syncBase', 'getAll')).toEqual(syncBase);
});

// Rules (Sample songs): a new install writes the samples with their tags: the English
// songs `English`, the Slovak ones `Slovak`, the folk songs also `folk`, Tichá noc
// also `Christmas`.
test('a new install has the tagged sample songs', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  const tags = Object.fromEntries((await inStore(page, 'songs', 'getAll')).map((stored) => [stored.title, stored.tags]));
  expect(tags).toEqual({
    'Amazing Grace': ['English'],
    'House of the Rising Sun': ['English', 'folk'],
    Greensleeves: ['English', 'folk'],
    'When the Saints Go Marching In': ['English'],
    'A od Prešova': ['folk', 'Slovak'],
    'Tichá noc': ['Christmas', 'Slovak'],
    'Tancuj, tancuj, vykrúcaj': ['folk', 'Slovak'],
  });
});
