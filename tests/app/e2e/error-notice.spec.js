// Unexpected errors (product spec app-shell.md, "Unexpected errors (M101)"): one flow.
// An error nothing caught shows the dialog "Something went wrong" with Close and Reload,
// once per start of the app; the screen below stays as it was (play mode: its song, and
// its arrow keys do not act while the dialog is open); Back closes it as Close; after a
// reload the next error shows it again, and its Reload reloads. The update notice wins:
// update-notice.spec.js. The ways of closing a dialog are tested once, for all dialogs.

import { test, expect } from '@playwright/test';

const message = (page) => page.getByRole('dialog', { name: 'Something went wrong' });
const title = (page) => page.locator('.song-header h1');
const throwError = (page) => page.evaluate(() => { setTimeout(() => { throw new Error('thrown on purpose'); }); });
const rejectPromise = (page) => page.evaluate(() => { Promise.reject(new Error('rejected on purpose')); });
// Waits until the app has logged the error, so a message it would show is there by then.
const logged = (page) => page.waitForEvent('console', (entry) => entry.text().startsWith('[setlist] Uncaught error'));

test('an uncaught error shows the message once per start, keeps the screen, and Reload reloads', async ({ page }) => {
  await page.goto('./#/play/setlist/sample-setlist/sample-amazing-grace');
  await expect(title(page)).toHaveText('Amazing Grace');

  await test.step('the message shows once, also for more errors', async () => {
    await throwError(page);
    await expect(message(page)).toBeVisible();
    await expect(message(page)).toContainText('Reloading the app usually fixes it. Nothing was deleted. Text you typed stays on screen if you close this.');
    await rejectPromise(page);
    await throwError(page);
    await expect.poll(() => page.locator('dialog[open]').count()).toBe(1);
  });

  await test.step('keys stay in the message; Close gives the song back', async () => {
    await page.keyboard.press('ArrowRight');
    await message(page).getByRole('button', { name: 'Close' }).click();
    await expect(message(page)).toHaveCount(0);
    await expect(title(page)).toHaveText('Amazing Grace');
  });

  await test.step('a later error shows nothing until a reload', async () => {
    await Promise.all([logged(page), throwError(page)]);
    await expect(message(page)).toHaveCount(0);
  });

  await test.step('after a reload it shows again, and Back closes it', async () => {
    await page.goto('./');
    await page.evaluate(() => { location.hash = '#/setlists'; });
    await expect(page.getByRole('heading', { name: 'Setlists' })).toBeVisible();
    await throwError(page);
    await expect(message(page)).toBeVisible();
    await page.goBack();
    await expect(message(page)).toHaveCount(0);
    await expect(page.getByText('11 songs')).toBeVisible();
  });

  await test.step('Reload reloads the app', async () => {
    await page.reload();
    await expect(page.getByText('11 songs')).toBeVisible();
    await rejectPromise(page);
    await expect(message(page)).toBeVisible();
    await page.evaluate(() => { window.beforeReload = true; });
    await message(page).getByRole('button', { name: 'Reload' }).click();
    // waitForFunction runs again after the reload destroys the page's context (WebKit).
    await page.waitForFunction(() => window.beforeReload === undefined);
  });
});
