// The More menu and Back up everything (product spec import-export.md: The More menu,
// Sending the file out, Back up everything; design guidelines, "Components (M008)"): the
// menu on the Songs screen (taps, Escape, a tap outside, Back, the browser's own close),
// the backup file (its name, its content, damaged records left out, nothing changed)
// and the share menu on a touch device (a stub of navigator.share: shared, closed).
// The one e2e test of the More menu and of sharing a file; the keys of the menu, an
// empty backup and a failing share menu are unit tests.

import { readFile } from 'node:fs/promises';
import { test, expect } from '@playwright/test';
import { inStore } from '../stored.js';

const moreButton = (page) => page.getByRole('button', { name: 'More' });
const menu = (page) => page.getByRole('menu', { name: 'More' });
const exportAll = (page) => page.getByRole('menuitem', { name: 'Back up everything' });
const importItem = (page) => page.getByRole('menuitem', { name: 'Import file' });
const focusedName = (page) => page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent);
const openDialogs = (page) => page.locator('dialog[open]').count();
const historyLength = (page) => page.evaluate(() => history.length);

/** Backs up all and returns the downloaded file's name and parsed content. */
async function downloadBackup(page) {
  const downloading = page.waitForEvent('download');
  await moreButton(page).click();
  await exportAll(page).click();
  const download = await downloading;
  return { name: download.suggestedFilename(), file: JSON.parse(await readFile(await download.path(), 'utf8')) };
}

const today = (page) => page.evaluate(() => {
  const now = new Date();
  return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
});

// A browser that cannot share files (WebKit in CI emulates an iPhone); the tests of
// the share menu below put a stub of it back.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    delete Navigator.prototype.share;
    delete Navigator.prototype.canShare;
  });
});

// Rules: the More button opens the menu with the focus on its first item; Escape and a
// tap outside close it without doing anything, the focus returns to More, the address
// and the history stay. Opening it adds nothing to the history; Back acts as without
// the menu and closes it. A close made by the browser itself (Android's back gesture)
// closes it without a choice, and the menu opens again. (The keys inside the menu:
// menu.test.js; the other screens' items: menu.test.js.)
test('the More menu on the Songs screen opens and closes without doing anything', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Songs' })).toBeVisible();
  const url = page.url();
  const entries = await historyLength(page);

  await moreButton(page).click();
  await expect(menu(page)).toBeVisible();
  await expect(moreButton(page)).toHaveAttribute('aria-expanded', 'true');
  await expect(menu(page).getByRole('menuitem')).toHaveText(['Import file', 'Export songs', 'Back up everything', 'Settings', 'About Setlist']);
  await expect(importItem(page)).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(menu(page)).toBeHidden();
  await expect(moreButton(page)).toHaveAttribute('aria-expanded', 'false');
  expect(await focusedName(page)).toBe('More');

  await test.step('a tap outside, on a row of the list: the menu closes and the row does not open', async () => {
    await moreButton(page).click();
    await expect(menu(page)).toBeVisible();
    const box = await page.locator('.song-row').first().boundingBox();
    await page.mouse.click(box.x + 10, box.y + box.height - 8);
    await expect(menu(page)).toBeHidden();
    expect(await focusedName(page)).toBe('More');
    await expect(page.getByRole('heading', { name: 'Songs' })).toBeVisible();
    expect(page.url()).toBe(url);
    expect(await historyLength(page)).toBe(entries);
  });

  await test.step('the browser closing the menu', async () => {
    await moreButton(page).click();
    await expect(menu(page)).toBeVisible();
    await page.evaluate(() => document.getElementById('more-menu').close());
    await expect(moreButton(page)).toHaveAttribute('aria-expanded', 'false');
    expect(await focusedName(page)).toBe('More');
    await moreButton(page).click();
    await expect(menu(page)).toBeVisible();
  });

  // From the Songs screen to the Setlists screen by a change of the address's hash, so
  // Back and Forward stay in one page as in the app. (Back and Forward across two page
  // loads failed in WebKit: the Songs screen did not show after Forward.)
  await test.step('Back closes the menu and goes back', async () => {
    await page.keyboard.press('Escape');
    await page.goto('./#/setlists');
    await expect(page.getByRole('heading', { name: 'Setlists' })).toBeVisible();
    await moreButton(page).click();
    await expect(menu(page)).toBeVisible();
    await page.goBack();
    await expect(page.getByRole('heading', { name: 'Songs' })).toBeVisible();
    expect(await openDialogs(page)).toBe(0);
    await page.goForward();
    await expect(page.getByRole('heading', { name: 'Setlists' })).toBeVisible();
    expect(await openDialogs(page)).toBe(0);
  });
});

// Rules: Back up everything downloads one file named setlist-backup-<date>.json with all good
// songs and setlists (damaged records left out) in the Setlist file format; the
// export changes nothing.
test('Back up everything downloads every song and setlist', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('11 songs')).toBeVisible();
  const times = { createdAt: '2026-10-01T08:00:00.000Z', updatedAt: '2026-10-02T08:00:00.000Z' };
  await inStore(page, 'songs', 'put', [
    { id: 'mine', title: 'Mine', artist: '<b>Me</b>', key: 'Am', format: 'chordpro', notation: 'german', text: '[Am]la', source: 'book', importedAt: '2026-10-01', ...times },
    { id: 'damaged', title: 12, text: 'secret words' },
  ]);
  await inStore(page, 'setlists', 'put', [
    { id: 'gig', name: 'Friday gig', songIds: ['mine', 'sample-amazing-grace'], ...times },
    { id: 'broken', name: '' },
  ]);
  const storedBefore = await inStore(page, 'songs', 'getAll');
  await page.reload();

  const { name, file } = await downloadBackup(page);
  expect(name).toBe(`setlist-backup-${await today(page)}.json`);
  expect(file).toMatchObject({ app: 'setlist', jsonVersion: 1 });
  expect(Date.parse(file.exportedAt)).not.toBeNaN();
  expect(file.songs).toHaveLength(12);
  expect(file.songs.map((song) => song.id)).not.toContain('damaged');
  expect(file.songs.find((song) => song.id === 'mine')).toEqual({
    id: 'mine', title: 'Mine', artist: '<b>Me</b>', key: 'Am', format: 'chordpro', notation: 'german', text: '[Am]la',
    source: 'book', importedAt: '2026-10-01', ...times,
  });
  expect(file.setlists.map((setlist) => setlist.id).sort()).toEqual(['gig', 'sample-campfire-evening', 'sample-setlist']);
  expect(file.setlists.find((setlist) => setlist.id === 'gig')).toEqual({ id: 'gig', name: 'Friday gig', songIds: ['mine', 'sample-amazing-grace'], ...times });

  expect(await inStore(page, 'songs', 'getAll')).toEqual(storedBefore);
  expect(await openDialogs(page)).toBe(0);
});

test.describe('on a touch device', () => {
  test.use({ hasTouch: true });

  // A stub of the share menu: it records the shared files, then does what
  // window.shareOutcome says — share, or reject with that error's name.
  const stubShare = (page) => page.addInitScript(() => {
    window.shared = [];
    window.shareOutcome = 'share';
    navigator.canShare = ({ files }) => files.every((file) => file instanceof File);
    navigator.share = async ({ files }) => {
      window.shared.push(...await Promise.all(files.map(async (file) => ({ name: file.name, type: file.type, text: await file.text() }))));
      if (window.shareOutcome !== 'share') throw new DOMException('stub', window.shareOutcome);
    };
  });

  // Rules: on a touch device that can share files, the share menu opens with the file;
  // nothing is downloaded. Closed without a choice: nothing else happens, no message.
  // (A share menu that fails otherwise: the decision is unit-tested in files.test.js.)
  test('Back up everything opens the share menu with the file', async ({ page }) => {
    await stubShare(page);
    let downloads = 0;
    page.on('download', () => { downloads += 1; });
    await page.goto('./');
    await moreButton(page).click();
    await exportAll(page).click();
    await expect.poll(() => page.evaluate(() => window.shared.length)).toBe(1);
    const [shared] = await page.evaluate(() => window.shared);
    expect(shared.name).toBe(`setlist-backup-${await today(page)}.json`);
    expect(shared.type).toBe('application/json');
    expect(JSON.parse(shared.text)).toMatchObject({ app: 'setlist', jsonVersion: 1 });
    expect(JSON.parse(shared.text).songs).toHaveLength(11);
    expect(downloads).toBe(0);
    expect(await openDialogs(page)).toBe(0);

    await test.step('a closed share menu does nothing else', async () => {
      await page.evaluate(() => { window.shareOutcome = 'AbortError'; });
      await moreButton(page).click();
      await exportAll(page).click();
      await expect.poll(() => page.evaluate(() => window.shared.length)).toBe(2);
      await page.waitForTimeout(300); // a download or a message would come now
      expect(downloads).toBe(0);
      expect(await openDialogs(page)).toBe(0);
    });
  });
});
