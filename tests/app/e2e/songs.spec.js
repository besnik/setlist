// Songs screen (product spec songs.md): the sample songs, the count, search and
// the empty state, and the row layout from the UX section.

import { test, expect } from '@playwright/test';

const rowTitles = (page) => page.locator('.song-row__title').allTextContents();
const search = (page) => page.getByRole('searchbox', { name: 'Search songs' });

// Rules (Song list, Sample songs, Search): the first start lists the sample songs by title
// with artist, key and count; search filters as you type (its rules: song-search.test.js).
test('the first start lists the sample songs', async ({ page }) => {
  await page.goto('./');

  await expect(page.getByRole('heading', { name: 'Songs' })).toBeVisible();
  await expect(page.getByText('11 songs')).toBeVisible();
  expect(await rowTitles(page)).toEqual([
    'A od Prešova',
    'Amazing Grace',
    'Greensleeves',
    'House of the Rising Sun',
    'Narodil se Kristus Pán',
    'Oh! Susanna',
    'Shenandoah',
    'Tancuj, tancuj, vykrúcaj',
    'Teče voda, teče',
    'Tichá noc',
    'When the Saints Go Marching In',
  ]);
  const first = page.locator('.song-row').first();
  await expect(first.locator('.song-row__artist')).toHaveText('Traditional');
  await expect(first.locator('.key-chip')).toHaveText('G');
  await expect(search(page)).not.toBeFocused();

  await test.step('search filters the list as you type and counts the matches', async () => {
    await search(page).pressSequentially('am');
    expect(await rowTitles(page)).toEqual(['Amazing Grace']);
    await expect(search(page)).toBeFocused();
    await expect(page.locator('.page-header__count')).toHaveText('1 of 11');
    await expect(page.locator('.song-row__match')).toHaveText('Am');

    await search(page).fill('');
    await expect(page.locator('.song-row')).toHaveCount(11);
    await expect(page.locator('.page-header__count')).toHaveText('11 songs');
  });

  // Rule (Search, T-150): no match names the text; Clear search shows all songs again
  // and puts the focus in the empty field.
  await test.step('no match offers Clear search', async () => {
    await search(page).fill('xyz');
    await expect(page.getByText('No songs match “xyz”')).toBeVisible();
    await page.getByRole('button', { name: 'Clear search' }).click();
    await expect(search(page)).toHaveValue('');
    await expect(search(page)).toBeFocused();
    await expect(page.locator('.song-row')).toHaveCount(11);
    await expect(page.locator('.page-header__count')).toHaveText('11 songs');
  });
});
