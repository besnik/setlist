// Song picker (product spec setlists.md: Choose songs; UX "Song picker screen"): Add
// songs on the Setlist screen opens it; the heading with the count, all songs with the
// setlist's checked, a tap anywhere on a row, the search, and Done saving the selection
// or saying that it could not; Cancel closing it without saving. The rest is in unit
// tests: the order rules, the limit of 500 and "nothing changed" (setlists.test.js), the
// empty states and the look of the failure message (song-picker-view.test.js).

import { test, expect } from '@playwright/test';
import { inStore } from '../stored.js';

const times = { createdAt: '2026-11-01T09:00:00.000Z', updatedAt: '2026-11-01T09:00:00.000Z' };
const SAMPLE = 'sample-setlist';
const SAMPLE_TITLES = ['Amazing Grace', 'Greensleeves', 'House of the Rising Sun', 'When the Saints Go Marching In', 'A od Prešova'];

const hash = (page) => page.evaluate(() => location.hash);
const historyLength = (page) => page.evaluate(() => history.length);
const pickerHeading = (page) => page.getByRole('heading', { name: 'Choose songs' });
const sampleHeading = (page) => page.getByRole('heading', { name: 'Sample setlist' });
const done = (page) => page.getByRole('button', { name: 'Done' });
const cancel = (page) => page.getByRole('button', { name: 'Cancel' });
const headerLine = (page) => page.locator('.picker-header__line');
const search = (page) => page.getByRole('searchbox', { name: 'Search songs' });
const rows = (page) => page.locator('.checkbox-row');
const rowOf = (page, title) => rows(page).filter({ has: page.locator('.song-row__title', { hasText: title }) });
const boxOf = (page, title) => rowOf(page, title).getByRole('checkbox');
const setlistTitles = (page) => page.locator('.song-row__title');
// The titles of the checked rows, in list order.
const checkedTitles = (page) => rows(page).evaluateAll((all) => all
  .filter((row) => row.querySelector('input').checked)
  .map((row) => row.querySelector('.song-row__title').textContent));

const storedSample = (page) => inStore(page, 'setlists', 'get', SAMPLE);

// Opens the sample setlist from the Setlists screen, then its song picker.
async function openPicker(page) {
  await page.goto('./#/setlists');
  await page.locator('.setlist-row', { hasText: 'Sample setlist' }).click();
  await expect(sampleHeading(page)).toBeVisible();
  await page.getByRole('link', { name: 'Add songs', exact: true }).click();
  await expect(pickerHeading(page)).toBeVisible();
}

// Rules (Setlist: Add songs; Choose songs; UX): Add songs opens the picker as a new
// history entry at its address; the heading, the name and the number of checked
// songs; all songs sorted as on the Songs screen, each with title, artist and key, the
// setlist's songs checked; Cancel and Done in the bar at the bottom of the window; no
// tab bar and no back button; the search field starts empty. A tap anywhere on a row
// checks or unchecks it; the search filters and keeps the checked songs; Done saves the
// selection (the order rules are in setlists.test.js) and shows the setlist.
test('Add songs opens the picker with all songs and the setlist\'s songs checked', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('.song-row__title')).toHaveCount(11); // the list is shown before it is read
  const libraryTitles = await page.locator('.song-row__title').allTextContents();
  await page.goto('./#/setlists');
  await page.locator('.setlist-row', { hasText: 'Sample setlist' }).click();
  await expect(sampleHeading(page)).toBeVisible();
  const length = await historyLength(page);
  await page.getByRole('link', { name: 'Add songs', exact: true }).click();

  await expect(pickerHeading(page)).toBeVisible();
  expect(await hash(page)).toBe(`#/setlist/${SAMPLE}/add`);
  expect(await historyLength(page)).toBe(length + 1);
  await expect(headerLine(page)).toHaveText('Sample setlist · 5 selected');
  await expect(search(page)).toHaveValue('');
  await expect(rows(page).locator('.song-row__title')).toHaveText(libraryTitles);
  expect(libraryTitles).toHaveLength(11);
  expect(await checkedTitles(page)).toEqual(libraryTitles.filter((title) => SAMPLE_TITLES.includes(title)));
  await expect(rowOf(page, 'Tichá noc').locator('.song-row__artist')).toHaveText('Franz X. Gruber, Joseph Mohr');
  await expect(rowOf(page, 'Tichá noc').locator('.key-chip')).toHaveText('C');
  await expect(page.locator('.tab-bar')).toHaveCount(0);
  await expect(page.locator('.back-button')).toHaveCount(0);
  for (const button of [cancel(page), done(page)]) {
    await expect(button).toBeInViewport({ ratio: 1 });
    expect(await button.evaluate((el) => getComputedStyle(el.closest('.action-bar')).position)).toBe('fixed');
  }

  await test.step('a tap anywhere on a row checks or unchecks it', async () => {
    const background = (title) => rowOf(page, title).evaluate((el) => getComputedStyle(el).backgroundColor);
    const unchecked = await background('Tichá noc');
    await rowOf(page, 'Tichá noc').locator('.song-row__title').click();
    await expect(boxOf(page, 'Tichá noc')).toBeChecked();
    await expect(headerLine(page)).toHaveText('Sample setlist · 6 selected');
    expect(await background('Tichá noc')).not.toBe(unchecked);

    await rowOf(page, 'Tichá noc').locator('.key-chip').click();
    await expect(boxOf(page, 'Tichá noc')).not.toBeChecked();
    await rowOf(page, 'Amazing Grace').locator('.song-row__artist').click();
    await expect(boxOf(page, 'Amazing Grace')).not.toBeChecked();
    await expect(headerLine(page)).toHaveText('Sample setlist · 4 selected');
    expect(await background('Tichá noc')).toBe(unchecked);

    await boxOf(page, 'Amazing Grace').press('Space'); // the keyboard works too
    await expect(boxOf(page, 'Amazing Grace')).toBeChecked();
  });

  await test.step('the search filters the rows and keeps the checked songs', async () => {
    await search(page).fill('tancuj');
    await expect(rows(page).locator('.song-row__title')).toHaveText(['Tancuj, tancuj, vykrúcaj']);
    await rows(page).first().click();
    await search(page).fill('GRACE ');
    await expect(rows(page).locator('.song-row__title')).toHaveText(['Amazing Grace']);
    await expect(boxOf(page, 'Amazing Grace')).toBeChecked();
    await search(page).fill('nothing like this');
    await expect(page.locator('.empty-state')).toHaveText('No songs found.');
    await expect(search(page)).toBeFocused();
    await search(page).fill('');
    await expect(rows(page)).toHaveCount(11);
    await expect(boxOf(page, 'Tancuj, tancuj, vykrúcaj')).toBeChecked();
    await expect(headerLine(page)).toHaveText('Sample setlist · 6 selected');

    await search(page).fill('grace'); // the search starts empty each time the picker opens
    await cancel(page).click();
    await expect(sampleHeading(page)).toBeVisible();
    await page.getByRole('link', { name: 'Add songs', exact: true }).click();
    await expect(search(page)).toHaveValue('');
    await expect(rows(page)).toHaveCount(11);
  });

  await test.step('a Done that cannot be saved shows the message and keeps the picker', async () => {
    await page.evaluate(() => {
      const put = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = () => { throw new DOMException('The quota has been exceeded.', 'QuotaExceededError'); };
      window.freeStorage = () => { IDBObjectStore.prototype.put = put; };
    });
    await boxOf(page, 'Tichá noc').check();
    await done(page).click();
    await expect(page.getByRole('alert')).toHaveText("Could not save the change. The device's storage is full or not available.");
    await expect(pickerHeading(page)).toBeVisible();
    await expect(boxOf(page, 'Tichá noc')).toBeChecked();
    await page.evaluate(() => window.freeStorage());
  });

  await test.step('Done saves the selection and shows the setlist', async () => {
    const afterOpen = await historyLength(page);
    await boxOf(page, 'Tichá noc').check();
    await boxOf(page, 'Tancuj, tancuj, vykrúcaj').check();
    await boxOf(page, 'Greensleeves').uncheck();
    await done(page).click();

    await expect(sampleHeading(page)).toBeVisible();
    expect(await hash(page)).toBe(`#/setlist/${SAMPLE}`);
    expect(await historyLength(page)).toBe(afterOpen); // back to the setlist's entry, no new one
    await expect(setlistTitles(page)).toHaveText(['Amazing Grace', 'House of the Rising Sun', 'When the Saints Go Marching In', 'A od Prešova', 'Tichá noc', 'Tancuj, tancuj, vykrúcaj']);
    await expect(page.locator('.screen-header__count')).toHaveText('6 songs');
    const stored = await storedSample(page);
    expect(stored.songIds).toEqual(['sample-amazing-grace', 'sample-house-of-the-rising-sun', 'sample-when-the-saints', 'sample-a-od-presova', 'sample-ticha-noc', 'sample-tancuj-tancuj-vykrucaj']);
    expect(stored.updatedAt > times.updatedAt).toBe(true);
  });
});

// Rules (Choose songs): Cancel closes the picker without saving and without a
// question; the setlist shows as it was; the picker does not stay in the history. (The
// ways of closing are tested once, on the add-song help.)
test('Cancel closes the picker without saving', async ({ page }) => {
  await openPicker(page);
  const before = await storedSample(page);
  const length = await historyLength(page);
  await boxOf(page, 'Tichá noc').check();
  await boxOf(page, 'Amazing Grace').uncheck();
  await cancel(page).click();
  await expect(sampleHeading(page)).toBeVisible();
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  expect(await hash(page)).toBe(`#/setlist/${SAMPLE}`);
  expect(await historyLength(page)).toBe(length);
  await expect(setlistTitles(page)).toHaveText(SAMPLE_TITLES);
  expect(await storedSample(page)).toEqual(before);
});
