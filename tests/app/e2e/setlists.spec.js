// Setlists screen and tab bar (product spec setlists.md: Navigation, Setlists screen,
// Create, Name, Saved on the device): switching tabs replaces the address and each
// screen keeps its state, the tab bar only on the two list screens, the list order
// and the counts, the empty state, damaged setlists logged, creating a setlist with
// the name question (it opens the new setlist; its errors and a failed save), and the
// layout on a 320 px phone. The Setlist screen itself: setlist.spec.js.

import { test, expect } from '@playwright/test';
import { expectNear } from '../pixels.js';

const times = (updatedAt) => ({ createdAt: '2026-11-01T09:00:00.000Z', updatedAt });
const SAMPLE_IDS = ['sample-amazing-grace', 'sample-greensleeves', 'sample-house-of-the-rising-sun', 'sample-when-the-saints'];

const tabBar = (page) => page.getByRole('navigation', { name: 'Main' });
const tab = (page, name) => tabBar(page).getByRole('link', { name });
const rows = (page) => page.locator('.setlist-row');
const rowTexts = async (page) => (await rows(page).evaluateAll((items) => items.map((row) => [
  row.querySelector('.setlist-row__name').textContent,
  row.querySelector('.setlist-row__count').textContent,
])));
const question = (page) => page.getByRole('dialog', { name: 'New setlist' });
const nameField = (page) => question(page).getByRole('textbox', { name: 'Name' });
const historyLength = (page) => page.evaluate(() => history.length);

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
async function withSetlists(page, setlists, { keepSample = true } = {}) {
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  if (!keepSample) await inStore(page, 'setlists', 'delete', 'sample-setlist');
  if (setlists.length > 0) await inStore(page, 'setlists', 'put', setlists);
}

// Rules (Navigation): both list screens have the tab bar with the shown screen's tab
// active; a switch replaces the address, so Back goes where it went before the switch;
// the active tab does nothing; #/setlists is the Setlists screen's address.
test('the tab bar switches screens without adding to the history', async ({ page }) => {
  await page.goto('./#/song/sample-amazing-grace');
  await expect(page.getByRole('heading', { name: 'Amazing Grace' })).toBeVisible();
  await page.evaluate(() => { location.hash = ''; });
  await expect(page.getByRole('heading', { name: 'Songs' })).toBeVisible();
  await expect(tab(page, 'Songs')).toHaveAttribute('aria-current', 'page');
  await expect(tab(page, 'Setlists')).not.toHaveAttribute('aria-current', 'page');
  const length = await historyLength(page);

  await tab(page, 'Setlists').click();
  await expect(page).toHaveURL(/#\/setlists$/);
  await expect(page.getByRole('heading', { name: 'Setlists' })).toBeVisible();
  await expect(tab(page, 'Setlists')).toHaveAttribute('aria-current', 'page');
  await expect(tab(page, 'Songs')).not.toHaveAttribute('aria-current', 'page');

  await tab(page, 'Setlists').click(); // the active tab: nothing happens
  await expect(page).toHaveURL(/#\/setlists$/);
  await tab(page, 'Songs').click();
  await expect(page.getByRole('heading', { name: 'Songs' })).toBeVisible();
  await tab(page, 'Setlists').click();
  await expect(page.getByRole('heading', { name: 'Setlists' })).toBeVisible();
  expect(await historyLength(page)).toBe(length);

  await page.goBack(); // before the switches: the Song view
  await expect(page.getByRole('heading', { name: 'Amazing Grace' })).toBeVisible();

  await page.goto('./#/setlists'); // the address opens the screen directly
  await expect(page.getByRole('heading', { name: 'Setlists' })).toBeVisible();
});

// Rule (Navigation): each screen keeps its state while the app stays open; a reload starts fresh.
test('each list screen keeps its search text and scroll position', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 400 });
  const many = Array.from({ length: 12 }, (_, index) => ({ id: `set-${index}`, name: `Set ${index}`, songIds: [], ...times(`2026-11-${10 + index}T09:00:00.000Z`) }));
  await withSetlists(page, many);
  await page.reload();
  // The Songs screen sets its scroll position when it shows: scroll only after that.
  await expect(page.getByText('7 songs')).toBeVisible();

  await page.evaluate(() => window.scrollTo(0, 150));
  await tab(page, 'Setlists').click();
  await expect(rows(page)).toHaveCount(13);
  await page.evaluate(() => window.scrollTo(0, 300));
  await tab(page, 'Songs').click();
  await expect(page.getByRole('heading', { name: 'Songs' })).toBeVisible();
  expectNear(await page.evaluate(() => window.scrollY), 150, 'Songs scroll position');
  await tab(page, 'Setlists').click();
  await expect(rows(page)).toHaveCount(13);
  expectNear(await page.evaluate(() => window.scrollY), 300, 'Setlists scroll position');

  await tab(page, 'Songs').click();
  await page.getByRole('searchbox', { name: 'Search songs' }).fill('am');
  await tab(page, 'Setlists').click();
  // Wait for the Setlists screen: until it shows, the Songs tab is still the active one and does nothing.
  await expect(rows(page)).toHaveCount(13);
  await tab(page, 'Songs').click();
  await expect(page.getByRole('searchbox', { name: 'Search songs' })).toHaveValue('am');
  await expect(page.locator('.song-row')).toHaveCount(1);

  await page.reload();
  await expect(page.getByRole('searchbox', { name: 'Search songs' })).toHaveValue('');
  await expect(page.locator('.song-row')).toHaveCount(7);
});

// Rule (Navigation): the tab bar shows only on the Songs and Setlists screens.
test('the tab bar is not on a setlist, the Song view or the song form', async ({ page }) => {
  await page.goto('./#/setlist/sample-setlist');
  await expect(page.getByRole('heading', { name: 'Sample setlist' })).toBeVisible();
  await expect(tabBar(page)).toHaveCount(0);
  await page.goto('./#/song/sample-amazing-grace');
  await expect(page.getByRole('heading', { name: 'Amazing Grace' })).toBeVisible();
  await expect(tabBar(page)).toHaveCount(0);
  await page.goto('./#/new');
  await expect(page.getByRole('heading', { name: 'New song' })).toBeVisible();
  await expect(tabBar(page)).toHaveCount(0);
});

// Rules (Setlists screen): the last changed first, the same moment by name then id;
// the count of setlists and of each one's songs that exist (a missing song is left out).
test('the list shows the last changed first with the song counts', async ({ page }) => {
  await withSetlists(page, [
    { id: 'b', name: 'Rehearsal', songIds: ['sample-greensleeves', 'deleted-song'], ...times('2026-11-20T09:00:00.000Z') },
    { id: 'a', name: 'rehearsal', songIds: ['sample-greensleeves'], ...times('2026-11-20T09:00:00.000Z') },
    { id: 'c', name: 'Old gig', songIds: [], ...times('2026-11-02T09:00:00.000Z') },
    { id: 'd', name: 'Friday gig', songIds: SAMPLE_IDS.slice(0, 3), ...times('2026-11-25T09:00:00.000Z') },
  ], { keepSample: false });
  await page.goto('./#/setlists');

  await expect(page.getByText('4 setlists')).toBeVisible();
  expect(await rowTexts(page)).toEqual([
    ['Friday gig', '3 songs'],
    ['rehearsal', '1 song'],
    ['Rehearsal', '1 song'],
    ['Old gig', '0 songs'],
  ]);
  await expect(page.getByRole('searchbox')).toHaveCount(0); // no search on this screen
});

// Rule (Setlists screen): with no setlists the empty state shows; the sample setlist on a new install.
test('the sample setlist, and the empty state without setlists', async ({ page }) => {
  await page.goto('./#/setlists');
  await expect(page.getByText('1 setlist', { exact: true })).toBeVisible();
  expect(await rowTexts(page)).toEqual([['Sample setlist', '4 songs']]);

  await inStore(page, 'setlists', 'delete', 'sample-setlist');
  await page.reload();
  await expect(page.getByText('0 setlists')).toBeVisible();
  await expect(page.getByText('No setlists yet. Tap + to add one.')).toBeVisible();
  await expect(rows(page)).toHaveCount(0);
});

// Rule (Saved on the device): a damaged setlist is left out, stays stored, and a warning without its content is logged.
test('a damaged setlist is left out and logged without its content', async ({ page }) => {
  const warnings = [];
  page.on('console', (message) => { if (message.type() === 'warning') warnings.push(message.text()); });
  await withSetlists(page, [{ id: 'broken', name: 'secret name', songIds: 'not a list', ...times('2026-11-20T09:00:00.000Z') }]);
  await page.goto('./#/setlists');

  await expect.poll(() => rowTexts(page)).toEqual([['Sample setlist', '4 songs']]);
  await expect.poll(() => warnings).toEqual(['[setlist] Damaged setlists in storage left out: 1']);
  expect(warnings.join(' ')).not.toContain('secret');
  expect((await inStore(page, 'setlists', 'getAll')).map((setlist) => setlist.id).sort()).toEqual(['broken', 'sample-setlist']);
});

// Rules (Create, Name): + opens the question with the empty, focused Name field; Enter
// or Create saves an empty setlist with the cleaned name and opens it as a new history
// entry; Back from it shows the Setlists screen with the new setlist first. Cancel,
// Escape and a tap outside save nothing and add no history entry.
test('a new setlist is created with the name question', async ({ page }) => {
  await page.goto('./#/setlists');
  await expect(rows(page)).toHaveCount(1);
  const length = await historyLength(page);

  await page.getByRole('button', { name: 'New setlist' }).click();
  await expect(question(page)).toBeVisible();
  await expect(nameField(page)).toBeFocused();
  await expect(nameField(page)).toHaveValue('');
  await nameField(page).fill('  Friday\tgig  ');
  await nameField(page).press('Enter');
  await expect(page.getByRole('heading', { name: 'Friday gig' })).toBeVisible();
  await expect(page.getByText('No songs yet. Tap Add songs to choose some.')).toBeVisible();
  expect(await page.evaluate(() => location.hash)).toMatch(/^#\/setlist\/[0-9a-f-]{36}$/);
  expect(await historyLength(page)).toBe(length + 1);
  await page.goBack();
  await expect(page.getByText('2 setlists')).toBeVisible();
  expect(await rowTexts(page)).toEqual([['Friday gig', '0 songs'], ['Sample setlist', '4 songs']]);

  await page.getByRole('button', { name: 'New setlist' }).click();
  await expect(nameField(page)).toHaveValue(''); // empty again
  await nameField(page).fill('Friday gig'); // the same name is allowed
  await question(page).getByRole('button', { name: 'Create' }).click();
  await expect(page.getByRole('heading', { name: 'Friday gig' })).toBeVisible();
  await page.getByRole('button', { name: 'Back to setlists' }).click();
  await expect(page.getByText('3 setlists')).toBeVisible();
  const settled = await historyLength(page);

  for (const close of [
    () => question(page).getByRole('button', { name: 'Cancel' }).click(),
    () => page.keyboard.press('Escape'),
    () => page.mouse.click(5, 5),
  ]) {
    await page.getByRole('button', { name: 'New setlist' }).click();
    await nameField(page).fill('Not saved');
    await close();
    await expect(question(page)).toBeHidden();
  }
  await expect(page.getByRole('button', { name: 'New setlist' })).toBeFocused();
  await expect(page.getByText('3 setlists')).toBeVisible();
  expect(await historyLength(page)).toBe(settled);

  await page.reload();
  expect((await rowTexts(page)).map(([name]) => name).sort()).toEqual(['Friday gig', 'Friday gig', 'Sample setlist']);
  const stored = await inStore(page, 'setlists', 'getAll');
  const created = stored.filter((setlist) => setlist.name === 'Friday gig');
  expect(created).toHaveLength(2);
  expect(created[0]).toMatchObject({ songIds: [] });
  expect(created[0].id).toMatch(/^[0-9a-f-]{36}$/);
  expect(created[0].updatedAt).toBe(created[0].createdAt);
});

// Rules (Name): an empty or too long name saves nothing; the question stays open with
// the message below the field, which gets the focus; typing is never cut off.
test('an invalid name keeps the question open with its message', async ({ page }) => {
  await page.goto('./#/setlists');
  await page.getByRole('button', { name: 'New setlist' }).click();

  await nameField(page).fill('   ');
  await question(page).getByRole('button', { name: 'Create' }).click();
  await expect(question(page)).toBeVisible();
  await expect(question(page).getByText('Enter a name.')).toBeVisible();
  await expect(nameField(page)).toHaveAttribute('aria-invalid', 'true');
  await expect(nameField(page)).toBeFocused();

  await nameField(page).fill('x'.repeat(130));
  await nameField(page).press('Enter');
  await expect(question(page).getByText('Too long: 130 characters, at most 100.')).toBeVisible();
  await expect(question(page).getByText('Enter a name.')).toHaveCount(0);
  await expect(nameField(page)).toHaveValue('x'.repeat(130));

  await nameField(page).fill('x'.repeat(100));
  await nameField(page).press('Enter');
  await expect(page.getByRole('heading', { name: 'x'.repeat(100) })).toBeVisible(); // the new setlist
  await page.goBack();
  await expect(page.getByText('2 setlists')).toBeVisible();

  await page.getByRole('button', { name: 'New setlist' }).click(); // opens without the old message
  await expect(question(page).locator('.field-message')).toHaveCount(0);
  await expect(nameField(page)).toHaveAttribute('aria-invalid', 'false');
});

// Rules (Saved on the device): without storage the Setlists screen shows the sample
// setlist; a failed create keeps the question open with the typed name and the message.
test('without storage a create fails inside the question', async ({ page }) => {
  await page.addInitScript(() => {
    IDBFactory.prototype.open = () => { throw new DOMException('Storage is not allowed', 'SecurityError'); };
  });
  await page.goto('./#/setlists');
  expect(await rowTexts(page)).toEqual([['Sample setlist', '4 songs']]);

  await page.getByRole('button', { name: 'New setlist' }).click();
  await nameField(page).fill('Friday gig');
  await question(page).getByRole('button', { name: 'Create' }).click();
  const failure = question(page).getByRole('alert');
  await expect(failure).toHaveText("Could not save the change. The device's storage is full or not available.");
  await expect(question(page)).toBeVisible();
  await expect(nameField(page)).toHaveValue('Friday gig');

  await nameField(page).fill(''); // the next try replaces the message
  await nameField(page).press('Enter');
  await expect(failure).toHaveCount(0);
  await expect(question(page).getByText('Enter a name.')).toBeVisible();

  await question(page).getByRole('button', { name: 'Cancel' }).click();
  expect(await rowTexts(page)).toEqual([['Sample setlist', '4 songs']]);
});

// UX (Tab bar, Setlists screen): on a 320 px phone the page never scrolls
// sideways, a long name ends with an ellipsis, the two tabs share the width at 56 px
// high, and the last row scrolls above the bar.
test('the Setlists screen and the tab bar fit a 320 px phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 400 });
  const many = Array.from({ length: 8 }, (_, index) => ({ id: `set-${index}`, name: `${'Very long setlist name '.repeat(4)}${index}`, songIds: [], ...times(`2026-11-${10 + index}T09:00:00.000Z`) }));
  await withSetlists(page, many);
  await page.goto('./#/setlists');
  await expect(rows(page)).toHaveCount(9);

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBe(0);
  const name = rows(page).filter({ hasText: 'Very long' }).first().locator('.setlist-row__name');
  const { scrollWidth, clientWidth, height } = await name.evaluate((el) => ({ scrollWidth: el.scrollWidth, clientWidth: el.clientWidth, height: el.getBoundingClientRect().height }));
  expect(scrollWidth).toBeGreaterThan(clientWidth);
  expect(height).toBeLessThan(30);

  for (const label of ['Songs', 'Setlists']) {
    const box = await tab(page, label).boundingBox();
    expect(box.width).toBeGreaterThanOrEqual(140);
    expect(box.height).toBe(56);
  }
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  const last = await rows(page).last().boundingBox();
  const bar = await tabBar(page).boundingBox();
  expect(last.y + last.height).toBeLessThanOrEqual(bar.y);
});
