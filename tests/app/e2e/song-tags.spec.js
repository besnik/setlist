// Song tags in storage (product spec songs.md, "Song tags", M203; data/database.js
// version 4): an upgrade from version 3 keeps every record as it is (a song without
// tags has none). The rules of a tag and the tags of the sample songs are unit tests
// (song-tags.test.js, song-fields.test.js); an edit that keeps the tags of a stored
// sample is in edit-song.spec.js.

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

// Filter by a tag and Search by tag (songs.md, "Song tags", T-177): the sample songs'
// tags as chips below the search field; the rules of the query are unit tests
// (song-search.test.js, tag-filter.test.js).
const search = (page) => page.getByRole('searchbox', { name: 'Search songs' });
const chip = (page, name) => page.getByRole('group', { name: 'Filter by tag' }).getByRole('button', { name, exact: true });
const titles = (page) => page.locator('.song-row__title');

// Rules (Filter by a tag; Search; Song list): the chips sorted; one tag on at a time,
// with the count "4 of 7"; the tag and the text together; the no-match texts; Clear
// search empties the text and turns the filter off; the search finds a tag.
test('the Songs screen filters by a tag and searches the tags', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  await expect(search(page)).toHaveAttribute('placeholder', 'Search title, artist, tag');
  await expect(page.getByRole('group', { name: 'Filter by tag' }).getByRole('button')).toHaveText(['Christmas', 'English', 'folk', 'Slovak']);

  await chip(page, 'folk').click();
  await expect(chip(page, 'folk')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('4 of 7')).toBeVisible();
  await expect(titles(page)).toHaveText(['A od Prešova', 'Greensleeves', 'House of the Rising Sun', 'Tancuj, tancuj, vykrúcaj']);

  await chip(page, 'Slovak').click();
  await expect(chip(page, 'folk')).toHaveAttribute('aria-pressed', 'false');
  await expect(chip(page, 'Slovak')).toHaveAttribute('aria-pressed', 'true');
  await search(page).fill('tich');
  await expect(titles(page)).toHaveText(['Tichá noc']);
  await expect(page.getByText('1 of 7')).toBeVisible();

  await search(page).fill('green');
  await expect(page.getByText('No songs match “green” in “Slovak”')).toBeVisible();
  await expect(page.getByText('Search looks in titles, artists and tags.')).toBeVisible();
  await page.getByRole('button', { name: 'Clear search' }).click();
  await expect(search(page)).toHaveValue('');
  await expect(search(page)).toBeFocused();
  await expect(chip(page, 'Slovak')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByText('7 songs')).toBeVisible();

  await search(page).fill('christ');
  await expect(titles(page)).toHaveText(['Tichá noc']);
  await search(page).fill('');
  await chip(page, 'English').click();
  await chip(page, 'English').click();
  await expect(chip(page, 'English')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByText('7 songs')).toBeVisible();
});

// Rules (Filter by a tag; setlists.md, Navigation): the filter is kept while the app is
// open (Setlists and back), starts off after a reload, and is off when no song has
// the tag any more; a songbook without tags has no row.
test('the filter is kept while the app is open, and goes off with its last song', async ({ page }) => {
  await page.goto('./');
  await chip(page, 'Christmas').click();
  await expect(page.getByText('1 of 7')).toBeVisible();
  await page.getByRole('link', { name: 'Setlists', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Setlists' })).toBeVisible();
  await page.getByRole('link', { name: 'Songs', exact: true }).click();
  await expect(chip(page, 'Christmas')).toHaveAttribute('aria-pressed', 'true');
  await expect(titles(page)).toHaveText(['Tichá noc']);

  // Delete the only Christmas song: the filter is off when the Songs screen shows.
  await page.getByRole('link', { name: /Tichá noc/ }).click();
  await page.getByRole('link', { name: 'Edit song' }).click();
  await page.getByRole('button', { name: 'Delete song' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByText('6 songs')).toBeVisible();
  await expect(chip(page, 'Christmas')).toHaveCount(0);
  await expect(chip(page, 'Slovak')).toHaveAttribute('aria-pressed', 'false');

  await chip(page, 'Slovak').click();
  await page.reload();
  await expect(page.getByText('6 songs')).toBeVisible();
  await expect(chip(page, 'Slovak')).toHaveAttribute('aria-pressed', 'false');
});

test('a songbook without tags has no tag row', async ({ page }) => {
  await seedDatabase(page, 4, { songs: [song('a'), song('b')] });
  await page.goto('./');
  await expect(page.getByText('2 songs')).toBeVisible();
  await expect(page.getByRole('group', { name: 'Filter by tag' })).toHaveCount(0);
});

// Rule (Tags in the song picker): the same row; the filter starts off each time the
// picker opens; a checked song the filter hides stays checked and counts.
test('the song picker filters by a tag and keeps hidden songs checked', async ({ page }) => {
  await page.goto('./#/setlists');
  await page.locator('.setlist-row', { hasText: 'Sample setlist' }).click();
  await page.getByRole('link', { name: 'Add songs', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Choose songs' })).toBeVisible();
  await expect(search(page)).toHaveAttribute('placeholder', 'Search title, artist, tag');

  await chip(page, 'Christmas').click();
  await expect(titles(page)).toHaveText(['Tichá noc']);
  await page.getByRole('checkbox').check();
  await expect(page.locator('.picker-header__line')).toContainText('6 selected');
  await chip(page, 'Slovak').click();
  await expect(titles(page)).toHaveText(['A od Prešova', 'Tancuj, tancuj, vykrúcaj', 'Tichá noc']);
  await chip(page, 'Slovak').click();
  await expect(titles(page)).toHaveCount(7);
  await expect(page.locator('.checkbox-row', { hasText: 'Tichá noc' }).getByRole('checkbox')).toBeChecked();

  await page.getByRole('button', { name: 'Cancel' }).click();
  await page.getByRole('link', { name: 'Add songs', exact: true }).click();
  await expect(chip(page, 'Christmas')).toHaveAttribute('aria-pressed', 'false');
  await expect(titles(page)).toHaveCount(7);
});
