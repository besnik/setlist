// Unexpected errors (product spec app-shell.md, "Unexpected errors (M101)"): an error
// nothing caught shows the dialog "Something went wrong" with Close and Reload, once per
// start of the app; Close leaves the screen as it was; Reload reloads; after a reload
// the next error shows it again. The update notice wins: update-notice.spec.js.

import { test, expect } from '@playwright/test';

const message = (page) => page.getByRole('dialog', { name: 'Something went wrong' });
const throwError = (page) => page.evaluate(() => { setTimeout(() => { throw new Error('thrown on purpose'); }); });
// Waits until the app has logged the error, so a message it would show is there by then.
const logged = (page) => page.waitForEvent('console', (message) => message.text().startsWith('[setlist] Uncaught error'));
const rejectPromise = (page) => page.evaluate(() => { Promise.reject(new Error('rejected on purpose')); });

test('an uncaught error shows the message once; Close keeps the screen; Reload reloads', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  await expect(message(page)).toHaveCount(0);

  await throwError(page);
  await expect(message(page)).toBeVisible();
  await expect(message(page)).toContainText('Reloading the app usually fixes it. Nothing was deleted. Text you typed stays on screen if you close this.');
  // More errors, also a rejected promise: still one message.
  await rejectPromise(page);
  await throwError(page);
  await expect.poll(() => page.locator('dialog[open]').count()).toBe(1);

  await message(page).getByRole('button', { name: 'Close' }).click();
  await expect(message(page)).toHaveCount(0);
  await expect(page.getByText('7 songs')).toBeVisible();
  // Once per start: a later error shows nothing.
  await Promise.all([logged(page), throwError(page)]);
  await expect(message(page)).toHaveCount(0);

  // After a reload the next error shows it again; its Reload reloads the app.
  await page.reload();
  await expect(page.getByText('7 songs')).toBeVisible();
  await rejectPromise(page);
  await expect(message(page)).toBeVisible();
  await page.evaluate(() => { window.beforeReload = true; });
  await message(page).getByRole('button', { name: 'Reload' }).click();
  // waitForFunction runs again after the reload destroys the page's context (WebKit).
  await page.waitForFunction(() => window.beforeReload === undefined);
});

// Rule: the message does not change the screen below: play mode stays on its song, and
// keys pressed in the message do not turn the song.
test('in play mode the message keeps the song, and its keys do not turn it', async ({ page }) => {
  await page.goto('./#/play/setlist/sample-setlist/sample-amazing-grace');
  const heading = page.locator('.song-header h1');
  await expect(heading).toHaveText('Amazing Grace');
  const first = 'Amazing Grace';

  await throwError(page);
  await expect(message(page)).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect(heading).toHaveText(first);
  await page.keyboard.press('Escape');
  await expect(message(page)).toHaveCount(0);
  await expect(heading).toHaveText(first);
  await expect(page).toHaveURL(/#\/play/);
});

// Rule: Back closes the message as Close does (a change of address).
test('Back closes the message', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  await page.evaluate(() => { location.hash = '#/setlists'; });
  await expect(page.getByRole('heading', { name: 'Setlists' })).toBeVisible();
  await throwError(page);
  await expect(message(page)).toBeVisible();
  await page.goBack();
  await expect(message(page)).toHaveCount(0);
  await expect(page.getByText('7 songs')).toBeVisible();
});
