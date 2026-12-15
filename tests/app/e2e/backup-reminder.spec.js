// The backup reminder (product spec import-export.md, "Backup reminder (M101)"; design
// guidelines, "Reminder card"): the card on the Songs screen when the data changed and
// the last backup is 30 days old, Not now, and Back up from the card and from the More
// menu through the share menu (closed without a choice: the card stays). Elsewhere: the
// change marked by a save (add-song.spec.js) and by an import that saved something
// (import.spec.js), Reset data forgetting it (reset-data.spec.js); the rule's edges (30
// and 7 days, the clock, no backup) and the stored state are unit tests
// (backup-reminder.test.js, backup-state-repository.test.js).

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

// Rules: changed and 42 days since the last backup → the card below the top bar
// (header and search field; T-150), above the list, says so, with Not now and Back up; only on the Songs screen. Not now
// takes it away and keeps it away after a restart (7 days, unit tests).
test('the reminder shows when due, and Not now puts it off', async ({ page }) => {
  await openWithState(page, { backupDaysAgo: 42, changedDaysAgo: 40 });
  await expect(card(page)).toContainText('Last backup: 42 days ago');
  await expect(card(page)).toContainText('Back up to keep a copy of your songs off this device.');
  await expect(card(page).getByRole('button')).toHaveText(['Not now', 'Back up']);
  const [cardBox, searchBox] = await Promise.all([card(page).boundingBox(), page.getByRole('searchbox').boundingBox()]);
  const firstRow = await page.locator('.song-row').first().boundingBox();
  expect(searchBox.y + searchBox.height).toBeLessThanOrEqual(cardBox.y);
  expect(cardBox.y + cardBox.height).toBeLessThanOrEqual(firstRow.y);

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
  await expect(page.locator('.song-row').first()).toBeVisible();
  await expect(card(page)).toHaveCount(0);
});

test.describe('on a touch device', () => {
  test.use({ hasTouch: true });

  // Rules: Back up on the card does what Back up everything does; a share menu closed
  // without a choice keeps the card and saves nothing. The reminder goes once the file
  // was sent — from the card or from the More menu — and the backup's time is saved
  // with no change since, so it stays away after a restart. No backup yet → "No backup yet".
  test('Back up from the card or the menu takes the card away', async ({ page }) => {
    // A stub of the share menu: it counts the shares, then does what window.shareOutcome
    // says — share, or reject with that error's name (as in backup.spec.js).
    await page.addInitScript(() => {
      window.shares = 0;
      window.shareOutcome = 'share';
      navigator.canShare = ({ files }) => files.every((file) => file instanceof File);
      navigator.share = async () => {
        window.shares += 1;
        if (window.shareOutcome !== 'share') throw new DOMException('stub', window.shareOutcome);
      };
    });
    await openWithState(page, { changedDaysAgo: 35 });
    await expect(card(page)).toContainText('No backup yet');
    const before = await stored(page);

    await test.step('the share menu closed without a choice: the card stays', async () => {
      await page.evaluate(() => { window.shareOutcome = 'AbortError'; });
      await card(page).getByRole('button', { name: 'Back up' }).click();
      await expect.poll(() => page.evaluate(() => window.shares)).toBe(1);
      await page.waitForTimeout(300); // a change of the card would come now
      await expect(card(page)).toBeVisible();
      expect(await stored(page)).toEqual(before);
    });

    await test.step('Back up everything in the More menu', async () => {
      await page.evaluate(() => { window.shareOutcome = 'share'; });
      await page.getByRole('button', { name: 'More' }).click();
      await page.getByRole('menuitem', { name: 'Back up everything' }).click();
      await expect(card(page)).toHaveCount(0);
      const state = await stored(page);
      expect(state.changedAt).toBeNull();
      expect(state.lastBackupAt).toBeGreaterThan(Date.now() - DAY);
      await page.reload();
      await expect(page.locator('.song-row').first()).toBeVisible();
      await expect(card(page)).toHaveCount(0);
    });

    await test.step('Back up on the card', async () => {
      await openWithState(page, { backupDaysAgo: 31, changedDaysAgo: 20 });
      await expect(card(page)).toContainText('Last backup: 31 days ago');
      await card(page).getByRole('button', { name: 'Back up' }).click();
      await expect(card(page)).toHaveCount(0);
      expect((await stored(page)).changedAt).toBeNull();
    });
  });
});
