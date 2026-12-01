// Edit setlist screen (product spec setlists.md: Edit setlist; Saved on the device —
// Save fails, The app was updated in another tab, Security; UX "Edit setlist screen"):
// Edit on the Setlist screen opens it; the header, the rows with their buttons and the
// empty state; the back button, Back and Escape (also after a direct address); an unknown
// setlist; move up / down and remove saved at once with their focus and scroll rules;
// rename with the name question; delete; a setlist deleted in another tab; failed
// changes; and the layout on a 320 px phone.

import { test, expect } from '@playwright/test';
import { expectNear } from '../pixels.js';

const times = { createdAt: '2026-11-01T09:00:00.000Z', updatedAt: '2026-11-01T09:00:00.000Z' };
const SAMPLE = 'sample-setlist';
const SAMPLE_TITLES = ['Amazing Grace', 'Greensleeves', 'House of the Rising Sun', 'When the Saints Go Marching In'];
const FAILURE = "Could not save the change. The device's storage is full or not available.";

const hash = (page) => page.evaluate(() => location.hash);
const historyLength = (page) => page.evaluate(() => history.length);
const editHeading = (page) => page.getByRole('heading', { name: 'Edit setlist' });
const setlistsHeading = (page) => page.getByRole('heading', { name: 'Setlists' });
const back = (page) => page.getByRole('button', { name: 'Back to setlist', exact: true });
const renameButton = (page) => page.getByRole('button', { name: 'Rename setlist', exact: true });
const rows = (page) => page.locator('.song-row');
const row = (page, index) => rows(page).nth(index);
const rowButton = (page, index, name) => row(page, index).getByRole('button', { name, exact: true });
const titles = (page) => page.locator('.song-row__title');
const headerLine = (page) => page.locator('.edit-header__line');
const failure = (page) => page.locator('.edit-failure');
const question = (page) => page.locator('dialog[open]');
const nameField = (page) => question(page).getByRole('textbox', { name: 'Name' });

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

// Opens the app once so the database exists (with the samples), then puts these setlists in.
async function withSetlists(page, setlists) {
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  await inStore(page, 'setlists', 'put', setlists);
}

// Opens the sample setlist from the Setlists screen, then its Edit setlist screen.
async function openEdit(page) {
  await page.goto('./#/setlists');
  await page.locator('.setlist-row', { hasText: 'Sample setlist' }).click();
  await expect(page.getByRole('heading', { name: 'Sample setlist' })).toBeVisible();
  await page.getByRole('link', { name: 'Edit' }).click();
  await expect(editHeading(page)).toBeVisible();
}

// Makes every later write of the page fail as with a full storage while `window.full` is true.
async function fillStorage(page) {
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    const remove = IDBObjectStore.prototype.delete;
    window.full = true;
    const failing = (original) => function (...args) {
      if (window.full) throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
      return original.apply(this, args);
    };
    IDBObjectStore.prototype.put = failing(put);
    IDBObjectStore.prototype.delete = failing(remove);
  });
}

// Rules (Setlist: Edit; Edit setlist: Open and close, Order and remove; UX): Edit opens
// the screen as a new history entry at its address; the heading, the name and count on
// one line, the back button, no Done; the songs in order with position, title and artist
// (no key chip, not links) and the row buttons, the first Move up and the last Move down
// disabled; Rename (at the heading) and Delete setlist; no tab bar.
test('Edit opens the Edit setlist screen with the songs and their buttons', async ({ page }) => {
  await page.goto('./#/setlists');
  await page.locator('.setlist-row', { hasText: 'Sample setlist' }).click();
  await expect(page.getByRole('heading', { name: 'Sample setlist' })).toBeVisible();
  const length = await historyLength(page);
  await page.getByRole('link', { name: 'Edit' }).click();

  await expect(editHeading(page)).toBeVisible();
  expect(await hash(page)).toBe(`#/setlist/${SAMPLE}/edit`);
  expect(await historyLength(page)).toBe(length + 1);
  await expect(headerLine(page)).toHaveText('Sample setlist · 4 songs');
  await expect(back(page)).toBeVisible();
  await expect(back(page)).toHaveAttribute('title', 'Back to setlist');
  await expect(page.getByRole('button', { name: /^(Done|Cancel|Save)$/ })).toHaveCount(0);
  await expect(page.locator('.song-row__position')).toHaveText(['1', '2', '3', '4']);
  await expect(titles(page)).toHaveText(SAMPLE_TITLES);
  await expect(row(page, 0).locator('.song-row__artist')).toHaveText('Traditional');
  await expect(page.locator('.song-row .key-chip')).toHaveCount(0);
  await expect(page.locator('a.song-row, .song-row a')).toHaveCount(0);
  for (let index = 0; index < 4; index += 1) {
    await expect(rowButton(page, index, 'Move up')).toBeEnabled({ enabled: index !== 0 });
    await expect(rowButton(page, index, 'Move down')).toBeEnabled({ enabled: index !== 3 });
    await expect(rowButton(page, index, 'Remove from setlist')).toBeEnabled();
  }
  await expect(rowButton(page, 0, 'Move up')).toHaveAttribute('title', 'Move up');
  await expect(renameButton(page)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Delete setlist' })).toBeVisible();
  await expect(page.locator('.tab-bar')).toHaveCount(0);
  await expect(renameButton(page)).toHaveAttribute('title', 'Rename setlist');

  await row(page, 1).locator('.song-row__title').click(); // the row itself does nothing
  await expect(editHeading(page)).toBeVisible();
  expect(await hash(page)).toBe(`#/setlist/${SAMPLE}/edit`);
});

// Rule (Open and close): opened from the setlist, the back button, Back and Escape show it again;
// the edit screen does not stay behind it in the history.
for (const [name, close] of [
  ['The back button', (page) => back(page).click()],
  ['Back', (page) => page.goBack()],
  ['Escape', (page) => page.keyboard.press('Escape')],
]) {
  test(`${name} shows the setlist again`, async ({ page }) => {
    await openEdit(page);
    const length = await historyLength(page);
    await close(page);
    await expect(page.getByRole('heading', { name: 'Sample setlist' })).toBeVisible();
    expect(await hash(page)).toBe(`#/setlist/${SAMPLE}`);
    expect(await historyLength(page)).toBe(length);
    await page.goBack();
    await expect(setlistsHeading(page)).toBeVisible();
  });
}

// Rule (Open and close): opened directly by its address, the back button and Escape show the
// setlist in its place.
for (const [name, close] of [
  ['The back button', (page) => back(page).click()],
  ['Escape', (page) => page.keyboard.press('Escape')],
]) {
  test(`${name} after a direct address shows the setlist`, async ({ page }) => {
    await page.goto('about:blank');
    await page.goto(`./#/setlist/${SAMPLE}/edit`);
    await expect(editHeading(page)).toBeVisible();
    const length = await historyLength(page);
    await close(page);
    await expect(page.getByRole('heading', { name: 'Sample setlist' })).toBeVisible();
    expect(await hash(page)).toBe(`#/setlist/${SAMPLE}`);
    expect(await historyLength(page)).toBe(length);
  });
}

// Rule (Open and close): an address of a setlist that does not exist shows the Setlists screen.
test('an unknown setlist shows the Setlists screen', async ({ page }) => {
  await page.goto('./#/setlist/no-such-setlist/edit');
  await expect(setlistsHeading(page)).toBeVisible();
  await expect.poll(() => hash(page)).toBe('#/setlists');
});

// Rules (Order and remove): Move up and Move down swap with the neighbour and save at
// once (the setlist shows the new order); the same button keeps the focus, or the
// other move button at the top or bottom; leaving asks nothing.
test('move up and move down save at once and keep the focus', async ({ page }) => {
  await openEdit(page);
  await rowButton(page, 1, 'Move down').click();
  await expect(titles(page)).toHaveText(['Amazing Grace', 'House of the Rising Sun', 'Greensleeves', 'When the Saints Go Marching In']);
  await expect(rowButton(page, 2, 'Move down')).toBeFocused();

  await rowButton(page, 2, 'Move down').click(); // Greensleeves becomes the last song
  await expect(titles(page)).toHaveText(['Amazing Grace', 'House of the Rising Sun', 'When the Saints Go Marching In', 'Greensleeves']);
  await expect(rowButton(page, 3, 'Move down')).toBeDisabled();
  await expect(rowButton(page, 3, 'Move up')).toBeFocused();

  await rowButton(page, 1, 'Move up').click(); // House of the Rising Sun becomes the first
  await expect(titles(page)).toHaveText(['House of the Rising Sun', 'Amazing Grace', 'When the Saints Go Marching In', 'Greensleeves']);
  await expect(rowButton(page, 0, 'Move down')).toBeFocused();
  await expect(page.locator('.song-row__position')).toHaveText(['1', '2', '3', '4']);

  await page.keyboard.press('Enter'); // the focused Move down: back to the second place
  await expect(row(page, 1).locator('.song-row__title')).toHaveText('House of the Rising Sun');
  await expect(rowButton(page, 1, 'Move down')).toBeFocused();

  const stored = await inStore(page, 'setlists', 'get', SAMPLE);
  expect(stored.songIds).toEqual(['sample-amazing-grace', 'sample-house-of-the-rising-sun', 'sample-when-the-saints', 'sample-greensleeves']);
  expect(stored.updatedAt > stored.createdAt).toBe(true);
  await back(page).click();
  await expect(page.getByRole('heading', { name: 'Sample setlist' })).toBeVisible();
  await expect(page.locator('.song-row__title')).toHaveText(['Amazing Grace', 'House of the Rising Sun', 'When the Saints Go Marching In', 'Greensleeves']);
});

// Rules (Order and remove): Remove takes the song out at once without a question, the
// song stays in the library; the next row's Remove gets the focus, or the back button after the
// last row; without songs the empty state shows and Rename and Delete setlist stay.
test('remove saves at once and moves the focus to the next row', async ({ page }) => {
  await openEdit(page);
  await rowButton(page, 1, 'Remove from setlist').click();
  await expect(question(page)).toHaveCount(0);
  await expect(titles(page)).toHaveText(['Amazing Grace', 'House of the Rising Sun', 'When the Saints Go Marching In']);
  await expect(headerLine(page)).toHaveText('Sample setlist · 3 songs');
  await expect(rowButton(page, 1, 'Remove from setlist')).toBeFocused();
  await expect(rowButton(page, 2, 'Move down')).toBeDisabled();

  await rowButton(page, 2, 'Remove from setlist').click(); // the last row: the back button gets the focus
  await expect(rows(page)).toHaveCount(2);
  await expect(back(page)).toBeFocused();

  await rowButton(page, 0, 'Remove from setlist').click();
  await rowButton(page, 0, 'Remove from setlist').click();
  await expect(page.locator('.empty-state')).toHaveText('No songs in this setlist.');
  await expect(headerLine(page)).toHaveText('Sample setlist · 0 songs');
  await expect(renameButton(page)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Delete setlist' })).toBeVisible();
  expect((await inStore(page, 'setlists', 'get', SAMPLE)).songIds).toEqual([]);

  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible(); // the songs stay in the library
});

// Rule (Order and remove): the screen keeps its scroll position after each change.
test('a change keeps the scroll position', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 400 });
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  const songIds = await page.evaluate(() => new Promise((resolve, reject) => {
    const open = indexedDB.open('setlist');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const request = open.result.transaction('songs').objectStore('songs').getAllKeys();
      request.onsuccess = () => { open.result.close(); resolve(request.result); };
    };
  }));
  await inStore(page, 'setlists', 'put', [{ id: 'long', name: 'Long', songIds, ...times }]);
  await page.goto('./#/setlist/long/edit');
  await expect(rows(page)).toHaveCount(7);

  // Rows 4 and 5 in the middle of the window, so a click does not scroll to reach them.
  await row(page, 4).evaluate((el) => el.scrollIntoView({ block: 'center' }));
  const before = await page.evaluate(() => window.scrollY);
  expect(before).toBeGreaterThan(0);
  await rowButton(page, 4, 'Move up').click();
  await expect(rowButton(page, 3, 'Move up')).toBeFocused();
  expectNear(await page.evaluate(() => window.scrollY), before, 'scroll position');
  await rowButton(page, 3, 'Remove from setlist').click();
  await expect(rows(page)).toHaveCount(6);
  expectNear(await page.evaluate(() => window.scrollY), before, 'scroll position');
});

// Rules (Rename and delete; Name; Security): Rename opens the question with the name;
// an invalid name keeps it open with its message; Save saves the cleaned name and the
// line below the heading shows it as plain text; the same name saves nothing; Cancel
// leaves the name.
test('rename saves the name with the name question', async ({ page }) => {
  await openEdit(page);
  await renameButton(page).click();
  await expect(question(page).getByRole('heading', { name: 'Rename setlist' })).toBeVisible();
  await expect(nameField(page)).toHaveValue('Sample setlist');
  await expect(nameField(page)).toBeFocused();

  await nameField(page).fill('   ');
  await question(page).getByRole('button', { name: 'Save' }).click();
  await expect(question(page).getByText('Enter a name.')).toBeVisible();
  await expect(nameField(page)).toHaveAttribute('aria-invalid', 'true');

  const name = '  <b>Friday</b>\tgig  ';
  await nameField(page).fill(name);
  await nameField(page).press('Enter');
  await expect(question(page)).toHaveCount(0);
  await expect(headerLine(page)).toHaveText('<b>Friday</b> gig · 4 songs');
  await expect(page.locator('.edit-header__line b')).toHaveCount(0);
  await expect(renameButton(page)).toBeFocused();
  const renamed = await inStore(page, 'setlists', 'get', SAMPLE);
  expect(renamed.name).toBe('<b>Friday</b> gig');

  await renameButton(page).click(); // the same name saves nothing
  await expect(nameField(page)).toHaveValue('<b>Friday</b> gig');
  await nameField(page).fill(' <b>Friday</b> gig ');
  await question(page).getByRole('button', { name: 'Save' }).click();
  await expect(question(page)).toHaveCount(0);
  expect((await inStore(page, 'setlists', 'get', SAMPLE)).updatedAt).toBe(renamed.updatedAt);

  await renameButton(page).click(); // Cancel keeps the name
  await nameField(page).fill('Other');
  await page.keyboard.press('Escape');
  await expect(question(page)).toHaveCount(0);
  await expect(editHeading(page)).toBeVisible(); // Escape closed only the question
  await expect(headerLine(page)).toHaveText('<b>Friday</b> gig · 4 songs');

  await back(page).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('<b>Friday</b> gig');
});

// Rules (Rename and delete): Delete setlist asks with the setlist's name; Cancel leaves
// it; Delete removes it (its songs stay) and shows the Setlists screen; Back then does
// not show the deleted setlist.
test('delete removes the setlist and shows the Setlists screen', async ({ page }) => {
  await withSetlists(page, [{ id: 'gig', name: 'Friday gig', songIds: ['sample-greensleeves'], ...times }]);
  await page.goto('./#/setlists');
  await page.locator('.setlist-row', { hasText: 'Friday gig' }).click();
  await page.getByRole('link', { name: 'Edit' }).click();
  await expect(editHeading(page)).toBeVisible();

  await page.getByRole('button', { name: 'Delete setlist' }).click();
  await expect(question(page).getByRole('heading')).toHaveText('Delete “Friday gig”?');
  await expect(question(page)).toContainText('The songs stay in your library.');
  await question(page).getByRole('button', { name: 'Cancel' }).click();
  await expect(question(page)).toHaveCount(0);
  expect(await inStore(page, 'setlists', 'get', 'gig')).toBeDefined();

  await page.getByRole('button', { name: 'Delete setlist' }).click();
  await question(page).getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(setlistsHeading(page)).toBeVisible();
  await expect.poll(() => hash(page)).toBe('#/setlists');
  await expect(page.locator('.setlist-row', { hasText: 'Friday gig' })).toHaveCount(0);
  expect(await inStore(page, 'setlists', 'get', 'gig')).toBeUndefined();
  expect(await inStore(page, 'songs', 'get', 'sample-greensleeves')).toBeDefined();

  await page.goBack();
  await expect(setlistsHeading(page)).toBeVisible();
  await page.goForward();
  await expect(setlistsHeading(page)).toBeVisible(); // the edit address of the deleted setlist
  await expect.poll(() => hash(page)).toBe('#/setlists');
});

// Rule (Rename and delete): opened directly by its address, Delete shows the Setlists screen in its place.
test('delete after a direct address shows the Setlists screen', async ({ page }) => {
  await withSetlists(page, [{ id: 'gig', name: 'Friday gig', songIds: [], ...times }]);
  await page.goto('./#/setlist/gig/edit');
  const length = await historyLength(page);
  await page.getByRole('button', { name: 'Delete setlist' }).click();
  await question(page).getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(setlistsHeading(page)).toBeVisible();
  expect(await hash(page)).toBe('#/setlists');
  expect(await historyLength(page)).toBe(length);
});

// Rule (Save fails): given the setlist was deleted in another tab, a move, a remove or
// a rename saves nothing (it does not come back) and the Setlists screen shows.
for (const [name, change] of [
  ['a move', (page) => rowButton(page, 0, 'Move down').click()],
  ['a remove', (page) => rowButton(page, 0, 'Remove from setlist').click()],
  ['a rename', async (page) => {
    await renameButton(page).click();
    await nameField(page).fill('Friday gig');
    await question(page).getByRole('button', { name: 'Save' }).click();
  }],
]) {
  test(`${name} of a setlist deleted in another tab shows the Setlists screen`, async ({ page }) => {
    await openEdit(page);
    await inStore(page, 'setlists', 'delete', SAMPLE);
    await change(page);
    await expect(setlistsHeading(page)).toBeVisible();
    await expect.poll(() => hash(page)).toBe('#/setlists');
    expect(await inStore(page, 'setlists', 'getAll')).toEqual([]);
    await expect(page.locator('.empty-state')).toHaveText('No setlists yet. Tap + to add one.');
  });
}

// Rules (Save fails): a failed move, remove or delete shows the setlist as stored and
// the message at the top (seen, the focus stays); the message stays until the next
// change; a failed rename keeps the question open with the typed name and the message.
test('a failed change shows the message until the next change', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 400 });
  await openEdit(page);
  await fillStorage(page);

  // Safari does not focus a tapped button, so the focus is put on it first.
  const pressed = rowButton(page, 3, 'Move up');
  await pressed.scrollIntoViewIfNeeded();
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  await pressed.focus();
  await pressed.click();
  await expect(failure(page)).toHaveText(FAILURE);
  await expect(failure(page)).toHaveAttribute('role', 'alert');
  await expect(titles(page)).toHaveText(SAMPLE_TITLES);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0); // the message is seen
  await expect(pressed).toBeFocused();

  await rowButton(page, 2, 'Remove from setlist').click();
  await expect(failure(page)).toHaveText(FAILURE);
  await expect(titles(page)).toHaveText(SAMPLE_TITLES);

  await page.getByRole('button', { name: 'Delete setlist' }).click();
  await question(page).getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(editHeading(page)).toBeVisible();
  await expect(failure(page)).toHaveText(FAILURE);

  await renameButton(page).click();
  await nameField(page).fill('Friday gig');
  await question(page).getByRole('button', { name: 'Save' }).click();
  await expect(question(page).getByRole('alert')).toHaveText(FAILURE);
  await expect(nameField(page)).toHaveValue('Friday gig');
  await question(page).getByRole('button', { name: 'Cancel' }).click();
  await expect(headerLine(page)).toHaveText('Sample setlist · 4 songs');

  await page.evaluate(() => { window.full = false; });
  await rowButton(page, 0, 'Move down').click(); // the next change clears the message
  await expect(failure(page)).toHaveCount(0);
  await expect(titles(page)).toHaveText(['Greensleeves', 'Amazing Grace', 'House of the Rising Sun', 'When the Saints Go Marching In']);
});

// Rule (Saved on the device): without storage the screen shows the sample setlist and
// every change fails with the message.
test('without storage every change fails with the message', async ({ page }) => {
  await page.addInitScript(() => {
    IDBFactory.prototype.open = () => { throw new DOMException('Storage is not allowed', 'SecurityError'); };
  });
  await openEdit(page);
  await rowButton(page, 0, 'Move down').click();
  await expect(failure(page)).toHaveText(FAILURE);
  await expect(titles(page)).toHaveText(SAMPLE_TITLES);
  await page.getByRole('button', { name: 'Delete setlist' }).click();
  await question(page).getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(editHeading(page)).toBeVisible();
  await expect(failure(page)).toHaveText(FAILURE);
});

// Rule (The app was updated in another tab): the notice bar shows, and a change fails with the message.
test('after an update in another tab a change fails with the message', async ({ page }) => {
  await openEdit(page);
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

  await rowButton(page, 0, 'Remove from setlist').click();
  await expect(failure(page)).toHaveText(FAILURE);
  await expect(titles(page)).toHaveText(SAMPLE_TITLES);
});

// UX (Edit setlist screen): on a 320 px phone the page never scrolls
// sideways; the name is shortened on one line and the count stays; Rename (44 × 44 px)
// fits next to the heading; Delete setlist has the full column width; the row buttons are 44 × 44 px; a long title wraps to two lines at most.
test('the Edit setlist screen fits a 320 px phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 500 });
  const name = 'A very long setlist name for the Friday gig at the old town square';
  await withSetlists(page, [{ id: 'long', name, songIds: ['sample-house-of-the-rising-sun', 'sample-when-the-saints'], ...times }]);
  await page.goto('./#/setlist/long/edit');
  await expect(editHeading(page)).toBeVisible();

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBe(0);
  const line = await headerLine(page).evaluate((el) => ({ height: el.getBoundingClientRect().height, lineHeight: parseFloat(getComputedStyle(el).lineHeight) }));
  expect(line.height).toBeLessThanOrEqual(line.lineHeight + 1); // one line
  const shortened = await page.locator('.edit-header__name').evaluate((el) => el.scrollWidth > el.clientWidth);
  expect(shortened).toBe(true);
  await expect(page.locator('.edit-header__count')).toBeInViewport({ ratio: 1 });
  const renameBox = await renameButton(page).boundingBox();
  const headingBox = await editHeading(page).boundingBox();
  expect(renameBox.x).toBeGreaterThan(headingBox.x + headingBox.width);
  expect(renameBox.x + renameBox.width).toBeLessThanOrEqual(320);
  expect([renameBox.width, renameBox.height]).toEqual([44, 44]);
  const deleteBox = await page.getByRole('button', { name: 'Delete setlist' }).boundingBox();
  expect([deleteBox.x, deleteBox.width]).toEqual([16, 288]); // the 288 px column between 16 px gutters

  for (const button of await page.locator('.row-button').all()) {
    const box = await button.boundingBox();
    expect([box.width, box.height]).toEqual([44, 44]);
  }
  // Remove at the left of the text, the moves at its right (far from each other)
  const textBox = await row(page, 0).locator('.song-row__text').boundingBox();
  const removeBox = await rowButton(page, 0, 'Remove from setlist').boundingBox();
  const downBox = await rowButton(page, 0, 'Move down').boundingBox();
  expect(removeBox.x + removeBox.width).toBeLessThanOrEqual(textBox.x);
  expect(downBox.x).toBeGreaterThanOrEqual(textBox.x + textBox.width);
  const title = page.locator('.song-row__title', { hasText: 'When the Saints' });
  const lines = await title.evaluate((el) => el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight));
  expect(Math.round(lines)).toBeLessThanOrEqual(2);
});
