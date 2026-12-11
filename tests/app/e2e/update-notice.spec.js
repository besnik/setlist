// The app was updated in another tab (product spec songs.md, "Manage songs (M005)"):
// when a newer app version opens the database with a higher version in another tab,
// this tab lets go of the storage and shows the notice bar with Reload; an open form
// keeps its text, and a Save there fails with the message of "Save fails". A tab of
// the old version that opens the storage only after that shows the notice too. The
// page moves down by the bar's height, so the bar covers no button (M101), and the bar
// takes the place of the error message (app-shell.md, "Unexpected errors (M101)").

import { test, expect } from '@playwright/test';

const notice = (page) => page.getByRole('alert').filter({ hasText: 'The app was updated.' });
const field = (page, label) => page.getByLabel(label, { exact: true });
const errorMessage = (page) => page.getByRole('dialog', { name: 'Something went wrong' });
const throwError = (page) => page.evaluate(() => { setTimeout(() => { throw new Error('thrown on purpose'); }); });

// Plays the newer app version: a second tab of the same site opens the database with
// a version one above the app's, which needs every older connection to close first.
async function openNewerVersion(page) {
  const other = await page.context().newPage();
  await other.goto('manifest.webmanifest');
  const versions = await other.evaluate(async () => {
    const current = (await indexedDB.databases()).find((db) => db.name === 'setlist').version;
    return new Promise((resolve, reject) => {
      const open = indexedDB.open('setlist', current + 1);
      open.onblocked = () => reject(new Error('blocked: an older tab did not let go'));
      open.onerror = () => reject(open.error);
      open.onsuccess = () => { const { version } = open.result; open.result.close(); resolve({ current, version }); };
    });
  });
  expect(versions.version).toBe(versions.current + 1);
  await other.close();
}

// Rule: the old tab lets go and shows the notice; Reload reloads the tab.
test('the notice shows when another tab upgrades the data, and Reload reloads', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  await expect(notice(page)).toHaveCount(0);

  await openNewerVersion(page);
  await expect(notice(page)).toBeVisible();
  await expect(notice(page)).toHaveCount(1);
  // The screen below stays as it was, moved down below the bar: its buttons are not covered.
  await expect(page.getByText('7 songs')).toBeVisible();
  const bar = await notice(page).boundingBox();
  const add = await page.getByRole('link', { name: 'Add song' }).boundingBox();
  expect(add.y).toBeGreaterThanOrEqual(bar.y + bar.height);

  await page.evaluate(() => { window.beforeReload = true; });
  await notice(page).getByRole('button', { name: 'Reload' }).click();
  // waitForFunction runs again after the reload destroys the page's context; a poll over
  // page.evaluate fails there with "Execution context was destroyed" (WebKit).
  await page.waitForFunction(() => window.beforeReload === undefined);
});

// Rules (app-shell.md, Unexpected errors): only one of the two shows, and the update
// notice wins — it closes an open error message, and a later error adds none.
test('the notice takes the place of the error message', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  await throwError(page);
  await expect(errorMessage(page)).toBeVisible();

  await openNewerVersion(page);
  await expect(notice(page)).toBeVisible();
  await expect(errorMessage(page)).toHaveCount(0);
});

test('an error after the notice adds no error message', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  await openNewerVersion(page);
  await expect(notice(page)).toBeVisible();

  await Promise.all([
    page.waitForEvent('console', (message) => message.text().startsWith('[setlist] Uncaught error')),
    throwError(page),
  ]);
  await expect(errorMessage(page)).toHaveCount(0);
  await expect(notice(page)).toHaveCount(1);
});

// Rule: a tab of the old version that opens the storage only after the newer version
// did (here: a reload that still runs the old app) shows the notice too, and never
// the sample songs in place of the user's songs.
test('an old tab started after the upgrade shows the notice, not the sample songs', async ({ page }) => {
  const messages = [];
  page.on('console', (message) => messages.push(message.text()));
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  await openNewerVersion(page);
  await expect(notice(page)).toBeVisible();

  await page.reload();
  await expect(notice(page)).toBeVisible();
  await expect(page.getByText('7 songs')).toHaveCount(0);
  expect(messages.some((text) => text.includes('The app was updated in another tab'))).toBe(true);
});

// Rule: an open form keeps its text on screen, and Save fails with the form's message.
test('an open form keeps its text and Save fails with the message', async ({ page }) => {
  // From the Songs screen, so the database is open when the newer version comes.
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  await page.getByRole('link', { name: 'Add song' }).click();
  await expect(page.getByRole('heading', { name: 'New song' })).toBeVisible();
  await field(page, 'Title').fill('Kept');
  await field(page, 'Text').fill('G\nevery word typed');

  await openNewerVersion(page);
  await expect(notice(page)).toBeVisible();
  await expect(field(page, 'Title')).toHaveValue('Kept');
  await expect(field(page, 'Text')).toHaveValue('G\nevery word typed');

  // The form bar sits below the notice: Save is reached by a tap.
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Could not save' })).toHaveText("Could not save the song. The device's storage is full or not available. Your text is still here — copy it somewhere safe.");
  await expect(field(page, 'Title')).toHaveValue('Kept');
  await expect(field(page, 'Text')).toHaveValue('G\nevery word typed');
  expect(await page.evaluate(() => location.hash)).toBe('#/new');
});
