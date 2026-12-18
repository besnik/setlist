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
// the tag any more. A songbook without tags has no row: tag-filter.test.js.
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

// Tags in the song form (songs.md, "Song tags", T-178): the field after Key with the
// song's tags as chips, the input with Add and the suggestions. The rules of adding a
// tag are unit tests (song-tags.test.js, addTag); the markup in tag-field.test.js.
const tagsInput = (page) => page.getByRole('textbox', { name: 'Tags' });
const songChips = (page) => page.getByRole('list', { name: 'Tags of this song' }).locator('.tag-field__name');
const suggestion = (page, name) => page.getByRole('group', { name: 'Suggested tags' }).getByRole('button', { name: `Add tag ${name}`, exact: true });
const formButton = (page, name) => page.getByRole('button', { name, exact: true });

// Rules (Tags in the song form; What a tag is): Add, Enter, a comma and a suggestion add a
// tag in its sorted place, in the songbook's spelling; a tag the song has is not added
// twice; × removes it; the suggestions; the tags are saved with the song.
test('the song form adds and removes tags', async ({ page }) => {
  await page.goto('./#/song/sample-greensleeves/edit');
  await expect(songChips(page)).toHaveText(['English', 'folk']);
  await expect(page.locator('.field-label')).toHaveText(['Title', 'Artist', 'Key', 'Tags', 'Format', 'Notation', 'Text', 'Source', 'Video']);

  // The empty, focused input suggests the most used tags that the song does not have.
  await tagsInput(page).click();
  await expect(page.getByRole('group', { name: 'Suggested tags' }).getByRole('button')).toHaveText(['+Slovak', '+Christmas']);

  await tagsInput(page).fill('slow  dance ');
  await formButton(page, 'Add').click();
  await expect(songChips(page)).toHaveText(['English', 'folk', 'slow dance']);
  await expect(tagsInput(page)).toHaveValue('');
  await expect(tagsInput(page)).toBeFocused();

  await tagsInput(page).pressSequentially('SLOVAK');
  await tagsInput(page).press('Enter');
  await tagsInput(page).pressSequentially('Folk,ballad,');
  await expect(songChips(page)).toHaveText(['ballad', 'English', 'folk', 'Slovak', 'slow dance']);
  await expect(tagsInput(page)).toHaveValue('');

  await tagsInput(page).fill('chri');
  await suggestion(page, 'Christmas').click();
  await expect(songChips(page)).toHaveText(['ballad', 'Christmas', 'English', 'folk', 'Slovak', 'slow dance']);

  await formButton(page, 'Remove tag ballad').click();
  await expect(songChips(page)).toHaveText(['Christmas', 'English', 'folk', 'Slovak', 'slow dance']);
  await expect(formButton(page, 'Remove tag Christmas')).toBeFocused();

  await formButton(page, 'Save').click();
  await expect(page).toHaveURL(/#\/song\/sample-greensleeves$/);
  const stored = (await inStore(page, 'songs', 'getAll')).find((stored) => stored.id === 'sample-greensleeves');
  expect(stored.tags).toEqual(['Christmas', 'English', 'folk', 'Slovak', 'slow dance']);
});

// Rules (Tags in the song form): an 11th tag or one over 30 characters is not added and
// its message shows, the text kept; Save adds a typed tag first, and stops with the
// message when it breaks a limit; a typed tag is an unsaved change and goes into the
// draft (kept as the other fields).
test('the song form keeps the tag limits and adds a typed tag on Save', async ({ page }) => {
  await page.goto('./');
  await page.goto('./#/song/sample-greensleeves/edit');
  const long = 'x'.repeat(34);
  await tagsInput(page).fill(long);
  await tagsInput(page).press('Enter');
  await expect(page.getByText('Too long: 34 characters, at most 30.')).toBeVisible();
  await expect(tagsInput(page)).toHaveValue(long);
  await expect(tagsInput(page)).toHaveAttribute('aria-invalid', 'true');

  await formButton(page, 'Save').click();
  await expect(page.getByText('Too long: 34 characters, at most 30.')).toBeVisible();
  await expect(tagsInput(page)).toHaveValue(long);
  await expect(tagsInput(page)).toBeFocused();
  await expect(page).toHaveURL(/\/edit$/);

  await tagsInput(page).fill('a,b,c,d,e,f,g,h,i,');
  await expect(songChips(page)).toHaveCount(10);
  await expect(page.getByText('At most 10 tags.')).toBeVisible();
  await expect(tagsInput(page)).toHaveValue('i');

  await formButton(page, 'Remove tag a').click();
  await tagsInput(page).fill('Last one');
  await formButton(page, 'Cancel').click();
  await expect(page.getByRole('dialog', { name: 'Discard changes?' })).toBeVisible();
  await formButton(page, 'Keep editing').click();

  await page.goBack();
  await page.goForward();
  await expect(page.getByRole('dialog', { name: 'Unsaved changes' })).toBeVisible();
  await formButton(page, 'Continue editing').click();
  await expect(songChips(page)).toHaveText(['b', 'c', 'd', 'e', 'English', 'f', 'folk', 'g', 'h', 'Last one']);

  await formButton(page, 'Save').click();
  await expect(page).toHaveURL(/#\/song\/sample-greensleeves$/);
  const stored = (await inStore(page, 'songs', 'getAll')).find((stored) => stored.id === 'sample-greensleeves');
  expect(stored.tags).toEqual(['b', 'c', 'd', 'e', 'English', 'f', 'folk', 'g', 'h', 'Last one']);
});

// Tags in the Song view (songs.md, "Song tags", T-179): a quiet row of the song's tags
// (sorted); a tap opens the Songs screen filtered by the tag with an empty search, and
// Back returns to the Song view; a song with no tags has no row; "+N" shows the rest;
// play mode shows no tags.
test('the Song view shows the tags and a tap filters the Songs screen', async ({ page }) => {
  await page.goto('./');
  await search(page).fill('green');
  await page.getByRole('link', { name: /Greensleeves/ }).click();
  const row = page.getByRole('group', { name: 'Tags' });
  await expect(row.getByRole('button')).toHaveText(['English', 'folk']);

  await row.getByRole('button', { name: 'folk' }).click();
  await expect(page.getByRole('heading', { name: 'Songs' })).toBeVisible();
  await expect(chip(page, 'folk')).toHaveAttribute('aria-pressed', 'true');
  await expect(search(page)).toHaveValue('');
  await expect(page.getByText('4 of 7')).toBeVisible();

  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Greensleeves' })).toBeVisible();
});

test('"+N" shows the tags behind it, and a song without tags has no row', async ({ page }) => {
  const times = { createdAt: '2026-11-28T09:30:00.000Z', updatedAt: '2026-11-29T10:00:00.000Z' };
  await seedDatabase(page, 4, { songs: [
    { id: 'many', title: 'Many', artist: 'Me', key: 'Am', text: 'la', format: 'plain', notation: 'german', tags: ['a', 'b', 'c', 'd', 'e'], ...times },
    { id: 'none', title: 'None', artist: 'Me', key: 'Am', text: 'la', format: 'plain', notation: 'german', ...times },
  ] });
  await page.goto('./#/song/many');
  const row = page.getByRole('group', { name: 'Tags' });
  await expect(row.getByRole('button')).toHaveText(['a', 'b', 'c', '+2']);
  await row.getByRole('button', { name: 'Show 2 more tags' }).click();
  await expect(row.getByRole('button')).toHaveText(['a', 'b', 'c', 'd', 'e']);

  await page.goto('./#/song/none');
  await expect(page.getByRole('heading', { name: 'None' })).toBeVisible();
  await expect(page.getByRole('group', { name: 'Tags' })).toHaveCount(0);
});
