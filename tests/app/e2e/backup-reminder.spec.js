// The backup reminder (product spec import-export.md, "Backup reminder (M101)"; design
// guidelines, "Reminder card"): the card on the Songs screen when the data changed and
// the last backup is 30 days old, Not now for 7 days, Back up from the card and from
// the More menu, a change marked by a save (not by the samples of the first start), and
// Reset data forgetting it. The rule's edges (30 and 7 days, the clock, no backup) are
// unit tests (backup-reminder.test.js), the stored state too (backup-state-repository.test.js).

import { test, expect } from '@playwright/test';

const DAY = 24 * 60 * 60 * 1000;
const card = (page) => page.getByRole('region', { name: 'Backup reminder' });
const songsHeading = (page) => page.getByRole('heading', { name: 'Songs', exact: true });
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('setlist.backup') ?? 'null'));

// Stores the reminder's state (times given in days before now) and loads the Songs screen.
async function openWithState(page, { backupDaysAgo = null, changedDaysAgo = null } = {}) {
  await page.goto('./');
  await expect(songsHeading(page)).toBeVisible();
  await page.evaluate(([backup, changed, day]) => {
    const at = (days) => (days === null ? null : Date.now() - days * day);
    localStorage.setItem('setlist.backup', JSON.stringify({ lastBackupAt: at(backup), changedAt: at(changed), snoozedAt: null }));
  }, [backupDaysAgo, changedDaysAgo, DAY]);
  await page.reload();
  await expect(page.locator('.song-row').first()).toBeVisible();
}

/** Starts Back up (from the card or the menu) and waits for the downloaded file. */
async function downloadFrom(page, start) {
  const downloading = page.waitForEvent('download');
  await start();
  await downloading;
}

// A browser that cannot share files: the backup is downloaded (as in backup.spec.js).
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    delete Navigator.prototype.share;
    delete Navigator.prototype.canShare;
  });
});

// Rules: changed and 42 days since the last backup → the card between the header and
// the search field says so, with Not now and Back up; only on the Songs screen. Not now
// takes it away and keeps it away after a restart (7 days, unit tests).
test('the reminder shows when due, and Not now puts it off', async ({ page }) => {
  await openWithState(page, { backupDaysAgo: 42, changedDaysAgo: 40 });
  await expect(card(page)).toContainText('Last backup: 42 days ago');
  await expect(card(page)).toContainText('Back up to keep a copy of your songs off this device.');
  await expect(card(page).getByRole('button')).toHaveText(['Not now', 'Back up']);
  const [cardBox, searchBox] = await Promise.all([card(page).boundingBox(), page.getByRole('searchbox').boundingBox()]);
  expect(cardBox.y + cardBox.height).toBeLessThanOrEqual(searchBox.y);

  await page.getByRole('link', { name: 'Setlists', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Setlists' })).toBeVisible();
  await expect(card(page)).toHaveCount(0);
  await page.getByRole('link', { name: 'Songs', exact: true }).click();
  await expect(card(page)).toBeVisible();

  await card(page).getByRole('button', { name: 'Not now' }).click();
  await expect(card(page)).toHaveCount(0);
  await expect(page.getByRole('searchbox')).toBeFocused();
  expect((await stored(page)).snoozedAt).toBeGreaterThan(Date.now() - DAY);
  await page.reload();
  await expect(page.getByText('7 songs')).toBeVisible();
  await expect(card(page)).toHaveCount(0);
});

// Rules: no backup yet and the first change 35 days ago → "No backup yet". Back up on
// the card sends the file out; the card goes and the backup's time is saved with no
// change since, so it stays away after a restart.
test('Back up on the card backs up and takes the card away', async ({ page }) => {
  await openWithState(page, { changedDaysAgo: 35 });
  await expect(card(page)).toContainText('No backup yet');
  await downloadFrom(page, () => card(page).getByRole('button', { name: 'Back up' }).click());
  await expect(card(page)).toHaveCount(0);
  const state = await stored(page);
  expect(state.changedAt).toBeNull();
  expect(state.lastBackupAt).toBeGreaterThan(Date.now() - DAY);
  await page.reload();
  await expect(page.getByText('7 songs')).toBeVisible();
  await expect(card(page)).toHaveCount(0);
});

// Rule: the reminder disappears as soon as Back up everything (More menu) sent the file.
test('Back up everything in the More menu takes the card away', async ({ page }) => {
  await openWithState(page, { backupDaysAgo: 31, changedDaysAgo: 20 });
  await expect(card(page)).toContainText('Last backup: 31 days ago');
  await downloadFrom(page, async () => {
    await page.getByRole('button', { name: 'More' }).click();
    await page.getByRole('menuitem', { name: 'Back up everything' }).click();
  });
  await expect(card(page)).toHaveCount(0);
  expect((await stored(page)).changedAt).toBeNull();
});

// Rules: not due → no card (nothing changed, or the backup is recent). The samples of the
// first start are no change; a saved song is, and the first change is kept.
test('a save marks the change, the samples do not', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  expect(await stored(page)).toBeNull();
  await expect(card(page)).toHaveCount(0);

  await page.getByRole('link', { name: 'Add song' }).click();
  await page.getByLabel('Title', { exact: true }).fill('Mine');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('heading', { name: 'Mine' })).toBeVisible();
  const first = (await stored(page)).changedAt;
  expect(first).toBeGreaterThan(Date.now() - DAY);
  expect((await stored(page)).lastBackupAt).toBeNull();

  await openWithState(page, { backupDaysAgo: 3, changedDaysAgo: 1 });
  await expect(card(page)).toHaveCount(0);
  await openWithState(page, { backupDaysAgo: 90 });
  await expect(card(page)).toHaveCount(0);
});

// Rule: Reset data forgets the state: no backup and no change, so no reminder.
test('Reset data forgets the reminder', async ({ page }) => {
  await openWithState(page, { backupDaysAgo: 42, changedDaysAgo: 40 });
  await expect(card(page)).toBeVisible();
  await page.goto('./#/settings');
  await page.getByRole('button', { name: 'Reset data…' }).click();
  await page.getByRole('dialog', { name: 'Reset data?' }).getByRole('button', { name: 'Reset' }).click();
  await expect(songsHeading(page)).toBeVisible();
  await expect(page.getByText('7 songs')).toBeVisible();
  await expect(card(page)).toHaveCount(0);
  expect(await stored(page)).toBeNull();
});
