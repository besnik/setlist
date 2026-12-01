// Song picker (product spec setlists.md: Choose songs; Saved on the device — Save fails,
// The app was updated in another tab; UX "Song picker screen"): Add songs on the
// Setlist screen opens it; the heading with the count, all songs with the setlist's
// checked, a tap anywhere on a row; the search and the empty states; Done applying the
// selection (order rules, nothing changed, the limit of 500, deleted songs left out, a
// deleted setlist); Cancel, Escape and Back (also after a direct address); an unknown
// setlist; failed Done; and the layout on a 320 px phone.

import { test, expect } from '@playwright/test';

const times = { createdAt: '2026-11-01T09:00:00.000Z', updatedAt: '2026-11-01T09:00:00.000Z' };
const SAMPLE = 'sample-setlist';
const SAMPLE_TITLES = ['Amazing Grace', 'Greensleeves', 'House of the Rising Sun', 'When the Saints Go Marching In'];
const SAMPLE_IDS = ['sample-amazing-grace', 'sample-greensleeves', 'sample-house-of-the-rising-sun', 'sample-when-the-saints'];
const FAILURE = "Could not save the change. The device's storage is full or not available.";

const hash = (page) => page.evaluate(() => location.hash);
const historyLength = (page) => page.evaluate(() => history.length);
const pickerHeading = (page) => page.getByRole('heading', { name: 'Choose songs' });
const sampleHeading = (page) => page.getByRole('heading', { name: 'Sample setlist' });
const setlistsHeading = (page) => page.getByRole('heading', { name: 'Setlists' });
const done = (page) => page.getByRole('button', { name: 'Done' });
const cancel = (page) => page.getByRole('button', { name: 'Cancel' });
const headerLine = (page) => page.locator('.picker-header__line');
const search = (page) => page.getByRole('searchbox', { name: 'Search songs' });
const rows = (page) => page.locator('.checkbox-row');
const rowOf = (page, title) => rows(page).filter({ has: page.locator('.song-row__title', { hasText: title }) });
const boxOf = (page, title) => rowOf(page, title).getByRole('checkbox');
const failure = (page) => page.locator('.picker-failure');
const setlistTitles = (page) => page.locator('.song-row__title');
// The titles of the checked rows, in list order.
const checkedTitles = (page) => rows(page).evaluateAll((all) => all
  .filter((row) => row.querySelector('input').checked)
  .map((row) => row.querySelector('.song-row__title').textContent));

// Runs one request on a store of the app's database from the page: 'getAll', 'get'
// (key), 'delete' (key) or 'put' (a list of records).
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

const storedSample = (page) => inStore(page, 'setlists', 'get', SAMPLE);

// Opens the app once so the database exists (with the samples), then puts these records in.
async function withRecords(page, store, records) {
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  await inStore(page, store, 'put', records);
}

// Opens the sample setlist from the Setlists screen, then its song picker.
async function openPicker(page) {
  await page.goto('./#/setlists');
  await page.locator('.setlist-row', { hasText: 'Sample setlist' }).click();
  await expect(sampleHeading(page)).toBeVisible();
  await page.getByRole('link', { name: 'Add songs', exact: true }).click();
  await expect(pickerHeading(page)).toBeVisible();
}

// Makes every later write of the page fail as with a full storage while `window.full` is true.
async function fillStorage(page) {
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    window.full = true;
    IDBObjectStore.prototype.put = function (...args) {
      if (window.full) throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
      return put.apply(this, args);
    };
  });
}

// Rules (Setlist: Add songs; Choose songs; UX): Add songs opens the picker as a new
// history entry at its address; the heading, the name and the number of checked
// songs; all songs sorted as on the Songs screen, each with title, artist and key, the
// setlist's songs checked; Cancel and Done in the bar at the bottom of the window; no
// tab bar and no back button; the search field starts empty.
test('Add songs opens the picker with all songs and the setlist\'s songs checked', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('.song-row__title')).toHaveCount(7); // the list is shown before it is read
  const libraryTitles = await page.locator('.song-row__title').allTextContents();
  await page.goto('./#/setlists');
  await page.locator('.setlist-row', { hasText: 'Sample setlist' }).click();
  await expect(sampleHeading(page)).toBeVisible();
  const length = await historyLength(page);
  await page.getByRole('link', { name: 'Add songs', exact: true }).click();

  await expect(pickerHeading(page)).toBeVisible();
  expect(await hash(page)).toBe(`#/setlist/${SAMPLE}/add`);
  expect(await historyLength(page)).toBe(length + 1);
  await expect(headerLine(page)).toHaveText('Sample setlist · 4 selected');
  await expect(search(page)).toHaveValue('');
  await expect(rows(page).locator('.song-row__title')).toHaveText(libraryTitles);
  expect(libraryTitles).toHaveLength(7);
  expect(await checkedTitles(page)).toEqual(libraryTitles.filter((title) => SAMPLE_TITLES.includes(title)));
  await expect(rowOf(page, 'Tichá noc').locator('.song-row__artist')).toHaveText('Franz X. Gruber, Joseph Mohr');
  await expect(rowOf(page, 'Tichá noc').locator('.key-chip')).toHaveText('C');
  await expect(page.locator('.tab-bar')).toHaveCount(0);
  await expect(page.locator('.back-button')).toHaveCount(0);
  for (const button of [cancel(page), done(page)]) {
    await expect(button).toBeInViewport({ ratio: 1 });
    expect(await button.evaluate((el) => getComputedStyle(el.closest('.action-bar')).position)).toBe('fixed');
  }
});

// Rule (Choose songs; UX): tapping anywhere on the row checks or unchecks it; the
// count follows; a checked row is tinted.
test('a tap anywhere on a row checks or unchecks it', async ({ page }) => {
  await openPicker(page);
  const background = (title) => rowOf(page, title).evaluate((el) => getComputedStyle(el).backgroundColor);
  const unchecked = await background('Tichá noc');

  await rowOf(page, 'Tichá noc').locator('.song-row__title').click();
  await expect(boxOf(page, 'Tichá noc')).toBeChecked();
  await expect(headerLine(page)).toHaveText('Sample setlist · 5 selected');
  expect(await background('Tichá noc')).not.toBe(unchecked);

  await rowOf(page, 'Tichá noc').locator('.key-chip').click();
  await expect(boxOf(page, 'Tichá noc')).not.toBeChecked();
  await rowOf(page, 'Amazing Grace').locator('.song-row__artist').click();
  await expect(boxOf(page, 'Amazing Grace')).not.toBeChecked();
  await expect(headerLine(page)).toHaveText('Sample setlist · 3 selected');
  expect(await background('Tichá noc')).toBe(unchecked);

  await boxOf(page, 'Amazing Grace').press('Space'); // the keyboard works too
  await expect(boxOf(page, 'Amazing Grace')).toBeChecked();
});

// Rules (Choose songs): the search filters as on the Songs screen; a checked song that
// is filtered out stays checked; "No songs found." for no match; the search text
// starts empty each time the picker opens.
test('the search filters the rows and keeps the checked songs', async ({ page }) => {
  await openPicker(page);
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
  await expect(rows(page)).toHaveCount(7);
  await expect(boxOf(page, 'Tancuj, tancuj, vykrúcaj')).toBeChecked();
  await expect(headerLine(page)).toHaveText('Sample setlist · 5 selected');

  await search(page).fill('grace');
  await cancel(page).click();
  await expect(sampleHeading(page)).toBeVisible();
  await page.getByRole('link', { name: 'Add songs', exact: true }).click();
  await expect(search(page)).toHaveValue('');
  await expect(rows(page)).toHaveCount(7);
});

// Rule (Choose songs): given the library has no songs, "No songs yet." shows; Cancel
// and Done still work.
test('an empty library shows "No songs yet."', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  for (const record of await inStore(page, 'songs', 'getAll')) await inStore(page, 'songs', 'delete', record.id);
  await page.goto(`./#/setlist/${SAMPLE}/add`);
  await expect(pickerHeading(page)).toBeVisible();
  await expect(page.locator('.empty-state')).toHaveText('No songs yet.');
  await expect(headerLine(page)).toHaveText('Sample setlist · 0 selected');
  await done(page).click();
  await expect(sampleHeading(page)).toBeVisible();
  await page.getByRole('link', { name: 'Add songs', exact: true }).click();
  await cancel(page).click();
  await expect(sampleHeading(page)).toBeVisible();
});

// Rules (Choose songs): Done saves — the songs that stay checked keep their order, the
// unchecked ones are removed, the newly checked ones follow in the order they were
// checked (a song unchecked and checked again keeps its place); then the setlist
// shows; the picker does not stay in the history.
test('Done saves the selection in the order rules', async ({ page }) => {
  await openPicker(page);
  const length = await historyLength(page);
  await boxOf(page, 'Tichá noc').check();
  await boxOf(page, 'A od Prešova').check();
  await boxOf(page, 'Greensleeves').uncheck();
  await boxOf(page, 'House of the Rising Sun').uncheck();
  await boxOf(page, 'House of the Rising Sun').check();
  await done(page).click();

  await expect(sampleHeading(page)).toBeVisible();
  expect(await hash(page)).toBe(`#/setlist/${SAMPLE}`);
  expect(await historyLength(page)).toBe(length); // back to the setlist's entry, no new one
  await expect(setlistTitles(page)).toHaveText(['Amazing Grace', 'House of the Rising Sun', 'When the Saints Go Marching In', 'Tichá noc', 'A od Prešova']);
  await expect(page.locator('.setlist-header__count')).toHaveText('5 songs');
  const stored = await storedSample(page);
  expect(stored.songIds).toEqual(['sample-amazing-grace', 'sample-house-of-the-rising-sun', 'sample-when-the-saints', 'sample-ticha-noc', 'sample-a-od-presova']);
  expect(stored.updatedAt > times.updatedAt).toBe(true);

  await page.goBack();
  await expect(setlistsHeading(page)).toBeVisible();
  await expect(page.locator('.setlist-row').first()).toContainText('5 songs');
});

// Rule (Choose songs): given nothing changed (also after checking and unchecking a
// song), Done saves nothing and the time of the last change stays.
test('Done with nothing changed saves nothing', async ({ page }) => {
  await openPicker(page);
  const before = await storedSample(page);
  await boxOf(page, 'Tichá noc').check();
  await boxOf(page, 'Tichá noc').uncheck();
  await boxOf(page, 'Greensleeves').uncheck();
  await boxOf(page, 'Greensleeves').check();
  await done(page).click();
  await expect(sampleHeading(page)).toBeVisible();
  await expect(setlistTitles(page)).toHaveText(SAMPLE_TITLES);
  expect(await storedSample(page)).toEqual(before);
});

// Rule (Choose songs): given more than 500 songs are checked, Done saves nothing and
// the message with the number shows at the top; the picker stays as it was.
test('more than 500 checked songs are not saved', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 500 });
  const songs = Array.from({ length: 501 }, (_, index) => ({
    id: `many-${index}`, title: `Song ${String(index).padStart(3, '0')}`, artist: '', key: '', text: '', format: 'plain', notation: 'german', ...times,
  }));
  await withRecords(page, 'songs', songs);
  await inStore(page, 'setlists', 'put', [{ id: 'full', name: 'Full', songIds: songs.slice(0, 500).map((song) => song.id), ...times }]);
  await page.goto('./#/setlist/full/add');
  await expect(headerLine(page)).toHaveText('Full · 500 selected');
  await boxOf(page, 'Song 500').check();
  await boxOf(page, 'Tichá noc').check();
  await expect(headerLine(page)).toHaveText('Full · 502 selected');
  await done(page).click();

  await expect(failure(page)).toHaveText('Too many songs: 502, at most 500.');
  await expect(failure(page)).toHaveAttribute('role', 'alert');
  await expect(failure(page)).toBeInViewport();
  await expect(pickerHeading(page)).toBeVisible();
  await expect(boxOf(page, 'Song 500')).toBeChecked();
  expect((await inStore(page, 'setlists', 'get', 'full')).songIds).toHaveLength(500);

  await boxOf(page, 'Song 500').uncheck();
  await boxOf(page, 'Song 000').uncheck();
  await done(page).click(); // 500 again: saved
  await expect(page.getByRole('heading', { name: 'Full' })).toBeVisible();
  const saved = (await inStore(page, 'setlists', 'get', 'full')).songIds;
  expect(saved).toHaveLength(500);
  expect(saved.at(-1)).toBe('sample-ticha-noc');
  expect(saved).not.toContain('many-0');
});

// Rules (Choose songs): Cancel, Escape and Back close the picker without saving and
// without a question; the setlist shows as it was; the picker does not stay in the
// history.
for (const [name, close] of [
  ['Cancel', (page) => cancel(page).click()],
  ['Escape', (page) => page.keyboard.press('Escape')],
  ['Back', (page) => page.goBack()],
]) {
  test(`${name} closes the picker without saving`, async ({ page }) => {
    await openPicker(page);
    const before = await storedSample(page);
    const length = await historyLength(page);
    await boxOf(page, 'Tichá noc').check();
    await boxOf(page, 'Amazing Grace').uncheck();
    await close(page);
    await expect(sampleHeading(page)).toBeVisible();
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    expect(await hash(page)).toBe(`#/setlist/${SAMPLE}`);
    expect(await historyLength(page)).toBe(length);
    await expect(setlistTitles(page)).toHaveText(SAMPLE_TITLES);
    expect(await storedSample(page)).toEqual(before);
    await page.goBack();
    await expect(setlistsHeading(page)).toBeVisible();
  });
}

// Rule (Choose songs): opened directly by its address, Done and Cancel show the
// setlist in its place.
for (const [name, close] of [
  ['Done', async (page) => { await boxOf(page, 'Tichá noc').check(); await done(page).click(); }],
  ['Cancel', (page) => cancel(page).click()],
]) {
  test(`${name} after a direct address shows the setlist`, async ({ page }) => {
    await page.goto(`./#/setlist/${SAMPLE}/add`);
    await expect(pickerHeading(page)).toBeVisible();
    const length = await historyLength(page);
    await close(page);
    await expect(sampleHeading(page)).toBeVisible();
    expect(await hash(page)).toBe(`#/setlist/${SAMPLE}`);
    expect(await historyLength(page)).toBe(length);
  });
}

// Rule (Choose songs): given the setlist does not exist, the Setlists screen shows.
test('an unknown setlist shows the Setlists screen', async ({ page }) => {
  await page.goto('./#/setlist/no-such-setlist/add');
  await expect(setlistsHeading(page)).toBeVisible();
  expect(await hash(page)).toBe('#/setlists');
});

// Rule (Save fails): given the setlist was deleted in another tab while the picker is
// open, Done saves nothing (it does not come back) and the Setlists screen shows.
test('Done on a setlist deleted in another tab shows the Setlists screen', async ({ page }) => {
  await openPicker(page);
  await inStore(page, 'setlists', 'delete', SAMPLE);
  await boxOf(page, 'Tichá noc').check();
  await done(page).click();
  await expect(setlistsHeading(page)).toBeVisible();
  await expect.poll(() => hash(page)).toBe('#/setlists');
  expect(await inStore(page, 'setlists', 'getAll')).toEqual([]);
});

// Rule (Choose songs): given a checked song was deleted in another tab while the
// picker is open, Done leaves it out.
test('Done leaves out a checked song deleted in another tab', async ({ page }) => {
  await openPicker(page);
  await boxOf(page, 'Tichá noc').check();
  await boxOf(page, 'A od Prešova').check();
  await inStore(page, 'songs', 'delete', 'sample-ticha-noc');
  await inStore(page, 'songs', 'delete', 'sample-greensleeves');
  await done(page).click();
  await expect(sampleHeading(page)).toBeVisible();
  await expect(setlistTitles(page)).toHaveText(['Amazing Grace', 'House of the Rising Sun', 'When the Saints Go Marching In', 'A od Prešova']);
  expect((await storedSample(page)).songIds).toEqual(['sample-amazing-grace', 'sample-house-of-the-rising-sun', 'sample-when-the-saints', 'sample-a-od-presova']);
});

// Rules (Save fails): a failed Done keeps the picker open with its boxes as they were
// and shows the message at the top (seen); a later Done that works saves.
test('a failed Done keeps the picker open with the message', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 400 });
  await openPicker(page);
  await fillStorage(page);
  await boxOf(page, 'Tichá noc').check();
  await boxOf(page, 'Amazing Grace').uncheck();
  await rowOf(page, 'When the Saints').scrollIntoViewIfNeeded();
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  await done(page).click();

  await expect(failure(page)).toHaveText(FAILURE);
  await expect(failure(page)).toHaveAttribute('role', 'alert');
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0); // the message is seen
  await expect(pickerHeading(page)).toBeVisible();
  await expect(boxOf(page, 'Tichá noc')).toBeChecked();
  await expect(boxOf(page, 'Amazing Grace')).not.toBeChecked();
  await expect(headerLine(page)).toHaveText('Sample setlist · 4 selected');
  expect((await storedSample(page)).songIds).toEqual(SAMPLE_IDS);

  await page.evaluate(() => { window.full = false; });
  await done(page).click();
  await expect(sampleHeading(page)).toBeVisible();
  await expect(setlistTitles(page)).toHaveText(['Greensleeves', 'House of the Rising Sun', 'When the Saints Go Marching In', 'Tichá noc']);
});

// Rule (Saved on the device): without storage the picker shows the sample setlist and
// Done fails with the message.
test('without storage Done fails with the message', async ({ page }) => {
  await page.addInitScript(() => {
    IDBFactory.prototype.open = () => { throw new DOMException('Storage is not allowed', 'SecurityError'); };
  });
  await openPicker(page);
  await expect(headerLine(page)).toHaveText('Sample setlist · 4 selected');
  await boxOf(page, 'Tichá noc').check();
  await done(page).click();
  await expect(failure(page)).toHaveText(FAILURE);
  await expect(boxOf(page, 'Tichá noc')).toBeChecked();
});

// Rule (The app was updated in another tab): the notice bar shows, and Done fails with the message.
test('after an update in another tab Done fails with the message', async ({ page }) => {
  await openPicker(page);
  const other = await page.context().newPage();
  await other.goto('manifest.webmanifest');
  await other.evaluate(async () => {
    const current = (await indexedDB.databases()).find((db) => db.name === 'setlist').version;
    await new Promise((resolve, reject) => {
      const open = indexedDB.open('setlist', current + 1);
      open.onblocked = () => reject(new Error('blocked: an older tab did not let go'));
      open.onerror = () => reject(open.error);
      open.onsuccess = () => { open.result.close(); resolve(); };
    });
  });
  await other.close();
  await expect(page.getByRole('alert').filter({ hasText: 'The app was updated.' })).toBeVisible();

  await boxOf(page, 'Tichá noc').check();
  await done(page).click();
  await expect(failure(page)).toHaveText(FAILURE);
  await expect(pickerHeading(page)).toBeVisible();
});

// UX (Song picker screen): on a 320 px phone the page never scrolls
// sideways; the name is shortened on one line and the count stays; the two buttons
// share the bar (140 px each, 44 px high); rows are at least 66 px high with a 22 px
// checkbox; the last row can be scrolled above the bar.
test('the song picker fits a 320 px phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 500 });
  const name = 'A very long setlist name for the Friday gig at the old town square';
  await withRecords(page, 'setlists', [{ id: 'long', name, songIds: ['sample-when-the-saints'], ...times }]);
  await page.goto('./#/setlist/long/add');
  await expect(pickerHeading(page)).toBeVisible();

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBe(0);
  const line = await headerLine(page).evaluate((el) => ({ height: el.getBoundingClientRect().height, lineHeight: parseFloat(getComputedStyle(el).lineHeight) }));
  expect(line.height).toBeLessThanOrEqual(line.lineHeight + 1); // one line
  expect(await page.locator('.picker-header__name').evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
  await expect(page.locator('.picker-header__count')).toBeInViewport({ ratio: 1 });

  const cancelBox = await cancel(page).boundingBox();
  const doneBox = await done(page).boundingBox();
  expect([Math.round(cancelBox.width), Math.round(doneBox.width)]).toEqual([140, 140]);
  expect([cancelBox.height, doneBox.height]).toEqual([44, 44]);
  expect(doneBox.x + doneBox.width).toBeLessThanOrEqual(320);

  for (const row of await rows(page).all()) expect((await row.boundingBox()).height).toBeGreaterThanOrEqual(66);
  const box = await boxOf(page, 'Amazing Grace').boundingBox();
  expect([box.width, box.height]).toEqual([22, 22]);

  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  const last = await rows(page).last().boundingBox();
  const bar = await page.locator('.action-bar').boundingBox();
  expect(last.y + last.height).toBeLessThanOrEqual(bar.y);
});
