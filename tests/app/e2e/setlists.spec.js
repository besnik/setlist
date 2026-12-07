// Setlists screen and tab bar (product spec setlists.md: Navigation, Create, Name):
// switching tabs replaces the address and each screen keeps its state; creating a
// setlist with the name question (it opens the new setlist). The list order, the
// counts, the empty state and the name errors are unit tests (setlists.test.js,
// setlists-view.test.js); damaged setlists: setlist-storage.spec.js. The Setlist
// screen itself: setlist.spec.js.

import { test, expect } from '@playwright/test';
import { expectNear } from '../pixels.js';

const times = (updatedAt) => ({ createdAt: '2026-11-01T09:00:00.000Z', updatedAt });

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
async function withSetlists(page, setlists) {
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  await inStore(page, 'setlists', 'put', setlists);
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

  // Rule (Navigation): each screen keeps its state while the app stays open; a reload starts fresh.
  await test.step('each list screen keeps its search text and scroll position', async () => {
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
