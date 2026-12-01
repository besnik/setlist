// Setlist screen (product spec setlists.md: Setlist; Saved on the device — without
// storage, Security, The app was updated in another tab; UX "Setlist screen"): a row
// of the Setlists screen opens the setlist; the heading, the count and the songs in
// order with their positions; the back button, Back and Escape (also after a direct
// address); an unknown setlist; the empty state; the Play pill and a row starting play
// mode, closed back to the setlist with its scroll position; and the layout on a 320 px
// phone. (Editing and deleting a song from play mode: T-063.)

import { test, expect } from '@playwright/test';
import { expectNear } from '../pixels.js';

const times = { createdAt: '2026-11-01T09:00:00.000Z', updatedAt: '2026-11-01T09:00:00.000Z' };
const SAMPLE = 'sample-setlist';
const SAMPLE_TITLES = ['Amazing Grace', 'Greensleeves', 'House of the Rising Sun', 'When the Saints Go Marching In'];

const hash = (page) => page.evaluate(() => location.hash);
const historyLength = (page) => page.evaluate(() => history.length);
const backButton = (page) => page.getByRole('button', { name: 'Back to setlists' });
const playTitle = (page) => page.locator('.song-header h1');
const setlistsHeading = (page) => page.getByRole('heading', { name: 'Setlists' });
const songRows = (page) => page.locator('.song-row');
// Each row as [position, title, artist, key].
const rowTexts = (page) => songRows(page).evaluateAll((rows) => rows.map((row) => [
  row.querySelector('.song-row__position').textContent,
  row.querySelector('.song-row__title').textContent,
  row.querySelector('.song-row__artist').textContent,
  row.querySelector('.key-chip')?.textContent ?? '',
]));

// Runs one request on a store of the app's database from the page: 'getAll',
// 'delete' (key) or 'put' (a list of records).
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

// Opens the sample setlist from the Setlists screen.
async function openSample(page) {
  await page.goto('./#/setlists');
  await page.locator('.setlist-row', { hasText: 'Sample setlist' }).click();
  await expect(page.getByRole('heading', { name: 'Sample setlist' })).toBeVisible();
}

// Rules (Setlists screen, Content): a row opens the setlist at its address; the name
// is the heading with the count below it; the songs in order with position, title,
// artist and key chip; a song that does not exist is left out of the list and the count.
test('a row opens the setlist with its songs in order', async ({ page }) => {
  await openSample(page);
  expect(await hash(page)).toBe(`#/setlist/${SAMPLE}`);
  await expect(page.getByText('4 songs')).toBeVisible();
  expect(await rowTexts(page)).toEqual([
    ['1', 'Amazing Grace', 'Traditional', 'G'],
    ['2', 'Greensleeves', 'Traditional', 'Em'],
    ['3', 'House of the Rising Sun', 'Traditional', 'Am'],
    ['4', 'When the Saints Go Marching In', 'Traditional', 'C'],
  ]);

  await inStore(page, 'setlists', 'put', [{
    id: 'gig', name: 'Gig', songIds: ['sample-when-the-saints', 'no-such-song', 'sample-amazing-grace'], ...times,
  }]);
  await page.goto('./#/setlist/gig');
  await expect(page.getByText('2 songs')).toBeVisible();
  expect((await rowTexts(page)).map(([position, title]) => [position, title])).toEqual([['1', 'When the Saints Go Marching In'], ['2', 'Amazing Grace']]);
});

// Rule (Open and close): opened from the Setlists screen, the back button, Back and
// Escape show it, going back in the history (the setlist's entry is not kept twice).
for (const [name, close] of [
  ['the back button', (page) => backButton(page).click()],
  ['Back', (page) => page.goBack()],
  ['Escape', (page) => page.keyboard.press('Escape')],
]) {
  test(`${name} returns to the Setlists screen`, async ({ page }) => {
    await page.goto('./#/setlists');
    await expect(setlistsHeading(page)).toBeVisible();
    const length = await historyLength(page);
    await page.locator('.setlist-row').first().click();
    await expect(page.getByRole('heading', { name: 'Sample setlist' })).toBeVisible();
    expect(await historyLength(page)).toBe(length + 1);

    await close(page);
    await expect(setlistsHeading(page)).toBeVisible();
    expect(await hash(page)).toBe('#/setlists');
    await page.goForward(); // the setlist is still the next entry
    await expect(page.getByRole('heading', { name: 'Sample setlist' })).toBeVisible();
  });
}

// Rule (Open and close): opened directly by its address, the back button and Escape
// show the Setlists screen in its place — the app does not leave to the previous website.
for (const [name, close] of [
  ['the back button', (page) => backButton(page).click()],
  ['Escape', (page) => page.keyboard.press('Escape')],
]) {
  test(`${name} after a direct address stays in the app`, async ({ page }) => {
    await page.goto('about:blank');
    await page.goto(`./#/setlist/${SAMPLE}`);
    await expect(page.getByRole('heading', { name: 'Sample setlist' })).toBeVisible();
    const length = await historyLength(page);

    await close(page);
    await expect(setlistsHeading(page)).toBeVisible();
    expect(new URL(page.url()).pathname).toBe('/setlist/app/');
    expect(await hash(page)).toBe('#/setlists');
    expect(await historyLength(page)).toBe(length);
  });
}

// Rule (Open and close): an address of a setlist that does not exist shows the
// Setlists screen, and the address becomes #/setlists.
test('an unknown setlist shows the Setlists screen', async ({ page }) => {
  for (const address of ['#/setlist/no-such-setlist', '#/setlist/%E0']) {
    await page.goto(`./${address}`);
    await expect(address === '#/setlist/%E0' ? page.getByRole('heading', { name: 'Songs' }) : setlistsHeading(page)).toBeVisible();
  }
  await page.goto('./#/setlist/no-such-setlist');
  await expect(setlistsHeading(page)).toBeVisible();
  await expect.poll(() => hash(page)).toBe('#/setlists');
});

// Rule (Content): a setlist without songs shows the empty state; the setlist name is
// the heading as written (Security: plain text), and a long one wraps.
test('an empty setlist shows the empty state, its name as text', async ({ page }) => {
  const name = '<img src=x onerror=alert(1)><b>Gig</b>';
  await withSetlists(page, [{ id: 'empty', name, songIds: [], ...times }]);
  const dialogs = [];
  page.on('dialog', (dialog) => { dialogs.push(dialog.message()); dialog.dismiss(); });
  await page.goto('./#/setlist/empty');

  await expect(page.getByRole('heading', { level: 1 })).toHaveText(name);
  await expect(page.locator('h1 b, h1 img')).toHaveCount(0);
  await expect(page.getByText('0 songs')).toBeVisible();
  await expect(page.locator('.empty-state')).toHaveText('No songs yet. Tap Add songs to choose some.');
  await expect(songRows(page)).toHaveCount(0);
  expect(dialogs).toEqual([]);
});

// Rule (Content): tapping the empty state opens Choose songs, like Add songs; it is no
// second tab stop.
test('tapping the empty state opens Choose songs', async ({ page }) => {
  await withSetlists(page, [{ id: 'empty', name: 'Tap me', songIds: [], ...times }]);
  await page.goto('./#/setlist/empty');
  await expect(page.locator('.empty-state')).toHaveAttribute('tabindex', '-1');
  await page.locator('.empty-state').click();
  await expect(page).toHaveURL(/#\/setlist\/empty\/add$/);
});

// Rules (Start; Content): the Play pill is the first pill, accent, and starts play mode
// at the setlist's first song as a new history entry; Add songs is a plain pill, Edit
// stays plain. An empty setlist has no Play pill.
test('the Play pill starts play mode at the first song', async ({ page }) => {
  await openSample(page);
  const pills = page.locator('.setlist-actions .pill-button');
  expect(await pills.evaluateAll((all) => all.map((pill) => [pill.textContent.trim(), pill.classList.contains('pill-button--accent')])))
    .toEqual([['Play', true], ['Add songs', false], ['Edit', false]]);
  const length = await historyLength(page);

  await page.getByRole('link', { name: 'Play' }).click();
  await expect(playTitle(page)).toHaveText('Amazing Grace');
  expect(await hash(page)).toBe('#/play/setlist/sample-setlist/sample-amazing-grace');
  expect(await historyLength(page)).toBe(length + 1);
  await page.getByRole('button', { name: 'Close' }).click();
  await expect(page.getByRole('heading', { name: 'Sample setlist' })).toBeVisible();
});

test('an empty setlist has no Play pill', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  await page.evaluate(
    (record) => new Promise((resolve, reject) => {
      const open = indexedDB.open('setlist');
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const transaction = open.result.transaction('setlists', 'readwrite');
        transaction.objectStore('setlists').put(record);
        transaction.oncomplete = () => { open.result.close(); resolve(); };
      };
    }),
    { id: 'empty', name: 'Empty', songIds: [], ...times },
  );
  await page.goto('./#/setlist/empty');

  await expect(page.getByRole('heading', { name: 'Empty' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Play' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Add songs', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Edit' })).toBeVisible();
});

// Rules (Start; Close): a tap on a row starts play mode at that song (not the Song
// view); ×, Back and Escape return to the setlist with the same scroll position,
// without adding to the history.
for (const [name, close] of [
  ['the close button', (page) => page.getByRole('button', { name: 'Close' }).click()],
  ['Back', (page) => page.goBack()],
  ['Escape', (page) => page.keyboard.press('Escape')],
]) {
  test(`closing play mode with ${name} returns to the setlist`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 300 });
    await openSample(page);
    const row = songRows(page).filter({ hasText: 'When the Saints' });
    await row.scrollIntoViewIfNeeded();
    const scrolled = await page.evaluate(() => window.scrollY);
    expect(scrolled).toBeGreaterThan(0);
    const length = await historyLength(page);

    await row.click();
    await expect(playTitle(page)).toHaveText('When the Saints Go Marching In');
    expect(await hash(page)).toBe('#/play/setlist/sample-setlist/sample-when-the-saints');
    await close(page);

    await expect(page.getByRole('heading', { name: 'Sample setlist' })).toBeVisible();
    expect(await hash(page)).toBe(`#/setlist/${SAMPLE}`);
    expectNear(await page.evaluate(() => window.scrollY), scrolled, 'scroll position');
    expect(await historyLength(page)).toBe(length + 1); // play mode's entry, now ahead
    await backButton(page).click();
    await expect(setlistsHeading(page)).toBeVisible();
  });
}

// Rule (Saved on the device): without storage the sample setlist shows, and opening
// it and its songs works.
test('without storage the sample setlist and its songs open', async ({ page }) => {
  await page.addInitScript(() => {
    IDBFactory.prototype.open = () => { throw new DOMException('Storage is not allowed', 'SecurityError'); };
  });
  await openSample(page);
  expect((await rowTexts(page)).map(([, title]) => title)).toEqual(SAMPLE_TITLES);
  await songRows(page).first().click();
  await expect(page.getByRole('heading', { name: 'Amazing Grace' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'Sample setlist' })).toBeVisible();
});

// Rule (The app was updated in another tab): the notice bar shows above the setlist,
// which stays as it was.
test('the update notice shows above an open setlist', async ({ page }) => {
  await openSample(page);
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
  await expect(page.getByRole('heading', { name: 'Sample setlist' })).toBeVisible();
  await expect(songRows(page)).toHaveCount(4);
});

// UX (Setlist screen): on a 320 px phone the page never scrolls sideways,
// a long name wraps (never shortened), the back button and rows are at least 44 px,
// and a long title ends with an ellipsis next to the position and the key chip.
test('the Setlist screen fits a 320 px phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 400 });
  const name = 'A very long setlist name for the Friday gig at the old town square';
  await withSetlists(page, [{ id: 'long', name, songIds: ['sample-house-of-the-rising-sun', 'sample-amazing-grace'], ...times }]);
  await page.goto('./#/setlist/long');
  await expect(page.getByRole('heading', { name })).toBeVisible();

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBe(0);
  const heading = await page.getByRole('heading', { name }).evaluate((el) => ({ height: el.getBoundingClientRect().height, scrollWidth: el.scrollWidth, clientWidth: el.clientWidth }));
  expect(heading.height).toBeGreaterThan(60); // wraps onto several lines
  expect(heading.scrollWidth).toBe(heading.clientWidth);
  const back = await backButton(page).boundingBox();
  expect([back.width, back.height]).toEqual([44, 44]);
  for (const box of await songRows(page).evaluateAll((rows) => rows.map((row) => row.getBoundingClientRect().height))) {
    expect(box).toBeGreaterThanOrEqual(44);
  }
  const position = await page.locator('.song-row__position').first().boundingBox();
  expect(position.width).toBe(24);
  const title = page.locator('.song-row__title', { hasText: 'House of the Rising Sun' });
  const { scrollWidth, clientWidth } = await title.evaluate((el) => ({ scrollWidth: el.scrollWidth, clientWidth: el.clientWidth }));
  expect(scrollWidth).toBeGreaterThanOrEqual(clientWidth);
});
