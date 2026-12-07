// Setlist screen (product spec setlists.md: Setlist; UX "Setlist screen"): a row of the
// Setlists screen opens the setlist; the songs in order with their positions; the back
// button; tapping the empty state opens Choose songs; the Play pill starts play mode and
// × closes it back to the setlist. The empty state, the name as text and the missing Play
// pill are unit tests (setlist-view.test.js); closing play mode and its scroll
// position: play-setlist.spec.js; storage and the update notice: setlist-storage.spec.js and
// update-notice.spec.js.

import { test, expect } from '@playwright/test';

const times = { createdAt: '2026-11-01T09:00:00.000Z', updatedAt: '2026-11-01T09:00:00.000Z' };
const SAMPLE = 'sample-setlist';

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

  // Rule (Open and close): opened from the Setlists screen, the back button shows it,
  // going back in the history (the setlist's entry is not kept twice).
  await test.step('the back button returns to the Setlists screen', async () => {
    await page.goto('./#/setlists');
    await expect(setlistsHeading(page)).toBeVisible();
    const length = await historyLength(page);
    await page.locator('.setlist-row').first().click();
    await expect(page.getByRole('heading', { name: 'Sample setlist' })).toBeVisible();
    expect(await historyLength(page)).toBe(length + 1);
    await backButton(page).click();
    await expect(setlistsHeading(page)).toBeVisible();
    expect(await hash(page)).toBe('#/setlists');
    await page.goForward(); // the setlist is still the next entry
    await expect(page.getByRole('heading', { name: 'Sample setlist' })).toBeVisible();
  });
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
// stays plain. (An empty setlist has no Play pill: setlist-view.test.js.)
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
