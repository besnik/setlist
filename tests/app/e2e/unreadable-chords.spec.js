// Chords the app cannot read (product spec songs.md, "Chords the app cannot read" and
// "Unreadable chords (T-101)"; play-mode.md, T-101): unreadable chords are marked in the
// Song view and play mode without moving anything; in the Song view the warning chip
// opens the panel (never together with the transpose panel); Switch to German /
// International saves the notation at once; Edit song opens the song form; play mode
// has no chip; the panel fits a 320 px phone.

import { test, expect } from '@playwright/test';
import { inStore } from '../stored.js';

const TIME = '2026-12-01T10:00:00.000Z';
const FAILURE = "Could not save the change. The device's storage is full or not available.";
const record = (id, changes = {}) => ({
  id, title: `Song ${id}`, artist: 'Band', key: 'E', format: 'plain', notation: 'international',
  text: 'E      H7\nAmazing grace\nE/H    A   H7\nhow sweet', createdAt: TIME, updatedAt: TIME, ...changes,
});
const SONGS = [
  record('ambiguous', { title: 'Ambiguous song' }),
  record('chordpro', { title: 'ChordPro song', format: 'chordpro', key: 'G', text: '[Intro]\n[G]Ama[CM7]zing [D]grace' }),
  record('clean', { title: 'Clean song', key: 'G', text: 'G  C\nla la' }),
  record('unknown', { title: 'Unknown song', notation: 'unknown' }),
];
const SETLIST = { id: 'gig', name: 'Gig', songIds: ['ambiguous', 'clean'], createdAt: TIME, updatedAt: TIME };

const warning = (page) => page.locator('[data-action="toggle-unreadable"]');
const keyChip = (page) => page.locator('[data-action="toggle-transpose"]');
const panel = (page) => page.getByRole('group', { name: "Chords that can't be transposed" });
const marks = (page) => page.locator('.unreadable-chord');
const stored = async (page, id) => (await inStore(page, 'songs', 'getAll')).find((song) => song.id === id);

test.beforeEach(async ({ page }) => {
  await page.goto('./');
  await inStore(page, 'songs', 'put', SONGS);
  await inStore(page, 'setlists', 'put', [SETLIST]);
});

// Rules: marked whether transposed or not, as written; the marks move nothing.
test('unreadable chords are marked in place', async ({ page }) => {
  await page.goto('./#/song/ambiguous');
  await expect(marks(page)).toHaveText(['H7', 'E/H', 'H7']);
  await expect(marks(page).first()).toHaveAttribute('title', "Can't be transposed");
  const line = page.locator('.chord-line').first();
  await expect(line).toHaveText('E      H7');

  // The mark takes no space: it starts right where the text before it ends.
  const offset = await page.evaluate(() => {
    const mark = /** @type {HTMLElement} */ (document.querySelector('.unreadable-chord'));
    const range = document.createRange();
    range.selectNodeContents(/** @type {Node} */ (mark.previousSibling));
    return mark.getBoundingClientRect().left - range.getBoundingClientRect().right;
  });
  expect(Math.abs(offset)).toBeLessThan(1);

  await page.goto('./#/song/chordpro');
  await expect(marks(page)).toHaveText(['Intro', 'CM7']);

  await page.goto('./#/song/clean');
  await expect(marks(page)).toHaveCount(0);
  await expect(warning(page)).toHaveCount(0);

  await page.goto('./#/song/unknown');
  await expect(marks(page)).toHaveCount(0);
  await expect(warning(page)).toHaveCount(0);
});

// Rules: the chip "⚠ N" follows the key chip; it opens and closes the panel; the panel
// and the transpose panel are never open together; Escape closes only the panel.
test('the warning chip opens the panel', async ({ page }) => {
  await page.goto('./#/song/ambiguous');
  await expect(warning(page)).toHaveText('2');
  await expect(warning(page)).toHaveAccessibleName("Chords that can't be transposed: 2");
  await expect(warning(page)).toHaveAttribute('aria-expanded', 'false');
  await expect(panel(page)).toHaveCount(0);

  await warning(page).click();
  await expect(panel(page)).toBeVisible();
  await expect(warning(page)).toHaveAttribute('aria-expanded', 'true');
  await expect(warning(page)).toBeFocused();
  await expect(panel(page).getByRole('heading')).toHaveText("2 chords can't be transposed");
  await expect(panel(page).getByRole('listitem')).toHaveText(['H7', 'E/H']);
  await expect(panel(page)).toContainText('In International notation H is not a note name.');
  await expect(panel(page).getByRole('button', { name: 'Switch to German' })).toBeVisible();

  await warning(page).click();
  await expect(panel(page)).toHaveCount(0);

  // One panel at a time.
  await warning(page).click();
  await keyChip(page).click();
  await expect(panel(page)).toHaveCount(0);
  await expect(page.getByRole('group', { name: 'Transpose', exact: true })).toBeVisible();
  await warning(page).click();
  await expect(page.getByRole('group', { name: 'Transpose', exact: true })).toHaveCount(0);
  await expect(panel(page)).toBeVisible();

  // Keyboard: key chip, warning chip, More, then the panel's buttons; Escape closes it.
  await keyChip(page).focus();
  await page.keyboard.press('Tab');
  await expect(warning(page)).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'More' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(panel(page).getByRole('button', { name: 'Switch to German' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(panel(page)).toHaveCount(0);
  await expect(warning(page)).toBeFocused();
  await expect(page).toHaveURL(/#\/song\/ambiguous$/);
});

// Rules: the switch saves the notation at once; the song shows with the new notation
// (moved by its transposition), the chip and the panel disappear, the focus goes to
// the key chip.
test('Switch to German saves the notation and clears the marks', async ({ page }) => {
  await inStore(page, 'songs', 'put', [record('ambiguous', { title: 'Ambiguous song', transpose: 2 })]);
  await page.goto('./#/song/ambiguous');
  await expect(page.locator('.chord-line').first()).toHaveText('F#     H7');
  await warning(page).click();
  await panel(page).getByRole('button', { name: 'Switch to German' }).click();

  await expect(warning(page)).toHaveCount(0);
  await expect(panel(page)).toHaveCount(0);
  await expect(marks(page)).toHaveCount(0);
  await expect(keyChip(page)).toBeFocused();
  await expect(page.locator('.chord-line').first()).toHaveText('F#     C#7');
  const saved = await stored(page, 'ambiguous');
  expect(saved.notation).toBe('german');
  expect(saved.transpose).toBe(2);
  expect(saved.text).toBe(SONGS[0].text);
  expect(saved.updatedAt).not.toBe(TIME);
});

// Rules: without a fixing switch only Edit song; it opens the song form.
test('Edit song opens the song form', async ({ page }) => {
  await page.goto('./#/song/chordpro');
  await warning(page).click();
  await expect(panel(page)).toContainText("The app doesn't know these chords. Fix them in Edit.");
  await expect(panel(page).getByRole('button', { name: /Switch/ })).toHaveCount(0);
  await panel(page).getByRole('link', { name: 'Edit song' }).click();
  await expect(page).toHaveURL(/#\/song\/chordpro\/edit$/);
});

// Rule: a failed switch shows the failure message; the song stays as it was.
test('a failed switch shows the message and keeps the song', async ({ page }) => {
  await page.goto('./#/song/ambiguous');
  await page.evaluate(() => {
    IDBObjectStore.prototype.put = function () {
      throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
    };
  });
  await warning(page).click();
  await panel(page).getByRole('button', { name: 'Switch to German' }).click();
  await expect(panel(page).getByRole('alert')).toHaveText(FAILURE);
  await expect(marks(page)).toHaveCount(3);
  await expect(panel(page).getByRole('button', { name: 'Switch to German' })).toBeFocused();
});

// Rule (play mode): the chords are marked, but there is no chip and no panel.
test('play mode marks the chords without a chip', async ({ page }) => {
  await page.goto('./#/play/setlist/gig/ambiguous');
  await expect(marks(page)).toHaveText(['H7', 'E/H', 'H7']);
  await expect(warning(page)).toHaveCount(0);
  await keyChip(page).click();
  await page.getByRole('group', { name: 'Transpose', exact: true }).getByRole('button', { name: 'Transpose up' }).click();
  await expect(marks(page)).toHaveText(['H7', 'E/H', 'H7']);
  await page.getByRole('button', { name: 'Next song' }).click();
  await expect(page.locator('.song-header h1')).toHaveText('Clean song');
  await expect(marks(page)).toHaveCount(0);
});

// UX: on a 320 px phone the open panel fits without sideways scroll.
test('the open panel fits a 320 px phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await inStore(page, 'songs', 'put', [record('ambiguous', { title: 'Ambiguous song', transpose: 2 })]);
  await page.goto('./#/song/ambiguous');
  await warning(page).click();
  await expect(panel(page)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  const chip = await warning(page).boundingBox();
  expect(chip.height).toBeGreaterThanOrEqual(44);
  const edit = await panel(page).getByRole('link', { name: 'Edit song' }).boundingBox();
  expect(edit.x + edit.width).toBeLessThanOrEqual(320 - 16 + 1);
});
