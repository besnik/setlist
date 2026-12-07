// Transpose in the Song view and play mode (product spec songs.md, Transpose, What
// transposing changes and "Transpose panel (T-098)"; play-mode.md, Font size and screen
// lock): the key chip opens the panel inline in the song header; −1 / +1 and Reset save
// the song's transposition at once and the chords follow; Done and Escape close the
// panel; the transposition is remembered, shared with play mode and kept by the song
// form; lists keep the key as written; songs with the notation `unknown` have no control.

import { test, expect } from '@playwright/test';
import { inStore } from '../stored.js';

const TIME = '2026-12-01T10:00:00.000Z';
const FAILURE = "Could not save the change. The device's storage is full or not available.";
const record = (id, changes = {}) => ({
  id, title: `Song ${id}`, artist: 'Band', key: 'G', format: 'plain', notation: 'international',
  text: 'G     C   D\nAmazing grace', createdAt: TIME, updatedAt: TIME, ...changes,
});
const SONGS = [
  record('plain', { title: 'Plain song' }),
  record('other', { title: 'Other song', key: 'Am', text: 'Am  E\nla la' }),
  record('no-key', { title: 'No key song', key: '', notation: 'german', text: 'E  A  H\nla la' }),
  record('not-chord', { title: 'Not a chord key', key: 'G dur' }),
  record('unknown', { title: 'Unknown song', notation: 'unknown' }),
  record('high', { title: 'High song', transpose: 11 }),
  record('low', { title: 'Low song', transpose: -11 }),
];
const SETLIST = { id: 'gig', name: 'Gig', songIds: ['plain', 'other'], createdAt: TIME, updatedAt: TIME };

const chip = (page) => page.locator('[data-action="toggle-transpose"]');
const panel = (page) => page.getByRole('group', { name: 'Transpose' });
const button = (page, name) => panel(page).getByRole('button', { name, exact: true });
const firstChords = (page) => page.locator('.chord-line').first();
const stored = async (page, id) => (await inStore(page, 'songs', 'getAll')).find((song) => song.id === id);

test.beforeEach(async ({ page }) => {
  await page.goto('./');
  await inStore(page, 'songs', 'put', SONGS);
  await inStore(page, 'setlists', 'put', [SETLIST]);
});

// Rules: the key chip is a button with ▾; it opens the panel in the song header (the
// focus stays on it) and shows ▴; the chip again or Done closes it; Escape inside the
// panel closes only the panel and returns the focus to the chip.
test('the key chip opens and closes the transpose panel', async ({ page }) => {
  await page.goto('./#/song/plain');
  await expect(chip(page)).toHaveText('G▾');
  await expect(chip(page)).toHaveAttribute('aria-expanded', 'false');
  await expect(panel(page)).toHaveCount(0);

  await chip(page).click();
  await expect(panel(page)).toBeVisible();
  await expect(chip(page)).toHaveText('G▴');
  await expect(chip(page)).toHaveAttribute('aria-expanded', 'true');
  await expect(chip(page)).toBeFocused();
  await expect(panel(page)).toContainText('original key');
  await expect(button(page, 'Reset to G')).toBeDisabled();

  await chip(page).click();
  await expect(panel(page)).toHaveCount(0);
  await expect(chip(page)).toHaveText('G▾');

  await chip(page).click();
  await button(page, 'Done').click();
  await expect(panel(page)).toHaveCount(0);
  await expect(chip(page)).toBeFocused();

  // Keyboard: Tab order chip, −1, +1, Reset (disabled: skipped), Done (in the Song view
  // the More button at the right of the title comes after the chip); Escape closes the
  // panel only.
  await chip(page).press('Enter');
  await expect(panel(page)).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'More' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(button(page, 'Transpose down')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(button(page, 'Transpose up')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(button(page, 'Done')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(panel(page)).toHaveCount(0);
  await expect(chip(page)).toBeFocused();
  await expect(page).toHaveURL(/#\/song\/plain$/);

  // Escape outside the panel closes the Song view as before.
  await page.keyboard.press('Escape');
  await expect(page).not.toHaveURL(/#\/song\/plain$/);
});

// Rules: −1 / +1 move one semitone and every chord follows, keeping its column; the chip
// and the result show "<original> → <new>"; past ±11 the transposition is 0 again.
test('−1 and +1 move the chords and wrap at ±11', async ({ page }) => {
  await page.goto('./#/song/plain');
  await chip(page).click();
  await button(page, 'Transpose up').click();
  await expect(chip(page)).toHaveText('G → Ab▴');
  await expect(chip(page)).toHaveClass(/key-chip--transposed/);
  await expect(panel(page)).toContainText('G → Ab');
  await expect(panel(page)).toContainText('+1 semitone');
  await expect(firstChords(page)).toHaveText('Ab    Db  Eb');
  await expect(button(page, 'Transpose up')).toBeFocused();

  await button(page, 'Transpose down').click();
  await button(page, 'Transpose down').click();
  await expect(chip(page)).toHaveText('G → F#▴');
  await expect(panel(page)).toContainText('−1 semitone');
  await expect(firstChords(page)).toHaveText('F#    B   C#');

  await page.goto('./#/song/high');
  await expect(chip(page)).toHaveText('G → F#▾');
  await chip(page).click();
  await button(page, 'Transpose up').click();
  await expect(chip(page)).toHaveText('G▴');
  await expect(firstChords(page)).toHaveText('G     C   D');
  expect('transpose' in (await stored(page, 'high'))).toBe(false);

  await page.goto('./#/song/low');
  await chip(page).click();
  await button(page, 'Transpose down').click();
  await expect(chip(page)).toHaveText('G▴');
});

// Rule: every tap is saved (each starts from the one before). Taps follow one another
// as the person taps; no test of how fast they are (golden principle: no timing edge cases).
test('every tap is saved', async ({ page }) => {
  await page.goto('./#/song/plain');
  await chip(page).click();
  await button(page, 'Transpose up').click();
  await button(page, 'Transpose up').click();
  await button(page, 'Transpose up').click();
  await expect(chip(page)).toHaveText('G → Bb▴');
  await expect(async () => expect((await stored(page, 'plain')).transpose).toBe(3)).toPass();
});

// Rules: Reset brings back the key as written and is then disabled (the focus moves on
// to Done); a key that is not a chord shows the shift and the short label "Reset";
// a song without a key has the Transpose pill, which then shows the shift.
test('Reset goes back to the key as written', async ({ page }) => {
  await page.goto('./#/song/plain');
  await chip(page).click();
  await button(page, 'Transpose up').click();
  await button(page, 'Transpose up').click();
  await expect(panel(page)).toContainText('+2 semitones');
  await button(page, 'Reset to G').click();
  await expect(chip(page)).toHaveText('G▴');
  await expect(button(page, 'Reset to G')).toBeDisabled();
  await expect(button(page, 'Done')).toBeFocused();
  await expect(firstChords(page)).toHaveText('G     C   D');

  await page.goto('./#/song/not-chord');
  await chip(page).click();
  await button(page, 'Transpose up').click();
  await button(page, 'Transpose up').click();
  await expect(chip(page)).toHaveText('G dur +2▴');
  await expect(panel(page)).not.toContainText('→');
  await expect(button(page, 'Reset')).toBeEnabled();
  await expect(firstChords(page)).toHaveText('A     D   E');

  await page.goto('./#/song/no-key');
  await expect(chip(page)).toHaveText('Transpose▾');
  await chip(page).click();
  await button(page, 'Transpose up').click();
  await expect(chip(page)).toHaveText('+1▴');
  await expect(firstChords(page)).toHaveText('F  B  C'); // German: B flat is B
});

// Rules: the transposition is saved at every tap, with the time of the last edit; it
// stays across a reload; the song form shows the text as written and Save keeps it.
test('the transposition is saved and kept by the song form', async ({ page }) => {
  await page.goto('./#/song/plain');
  await chip(page).click();
  await button(page, 'Transpose down').click();
  await expect(chip(page)).toHaveText('G → F#▴');
  const saved = await stored(page, 'plain');
  expect(saved.transpose).toBe(-1);
  expect(saved.updatedAt > TIME).toBe(true);
  expect(saved.text).toBe(SONGS[0].text);
  expect(saved.key).toBe('G');

  await page.reload();
  await expect(chip(page)).toHaveText('G → F#▾');
  await expect(panel(page)).toHaveCount(0); // the panel is not remembered
  await expect(firstChords(page)).toHaveText('F#    B   C#');

  await page.getByRole('link', { name: 'Edit song' }).click();
  await expect(page.getByLabel('Text', { exact: true })).toHaveValue(SONGS[0].text);
  await expect(page.getByLabel('Key', { exact: true })).toHaveValue('G');
  await page.getByLabel('Title', { exact: true }).fill('Plain song again');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.locator('.song-header h1')).toHaveText('Plain song again');
  await expect(chip(page)).toHaveText('G → F#▾');
  expect((await stored(page, 'plain')).transpose).toBe(-1);
});

// Rule: a failed save shows the failure message of Save fails; the song stays as it was.
test('a failed save shows the message and keeps the song as it was', async ({ page }) => {
  await page.goto('./#/song/plain');
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    window.full = true;
    IDBObjectStore.prototype.put = function (...args) {
      if (window.full) throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
      return put.apply(this, args);
    };
  });
  await chip(page).click();
  await button(page, 'Transpose up').click();
  await expect(panel(page).getByRole('alert')).toHaveText(FAILURE);
  await expect(chip(page)).toHaveText('G▴');
  await expect(firstChords(page)).toHaveText('G     C   D');
  expect('transpose' in (await stored(page, 'plain'))).toBe(false);

  await page.evaluate(() => { window.full = false; });
  await button(page, 'Transpose up').click();
  await expect(chip(page)).toHaveText('G → Ab▴');
  await expect(panel(page).getByRole('alert')).toHaveCount(0);
});

// Rules (play mode): the same chip and panel; the transposition is the song's own; the
// panel closes when another song shows.
test('play mode shows the same transposition and closes the panel on another song', async ({ page }) => {
  await page.goto('./#/song/plain');
  await chip(page).click();
  await button(page, 'Transpose up').click();
  await expect(chip(page)).toHaveText('G → Ab▴');

  await page.goto('./#/play/setlist/gig/plain');
  await expect(chip(page)).toHaveText('G → Ab▾');
  await expect(firstChords(page)).toHaveText('Ab    Db  Eb');
  await chip(page).click();
  await button(page, 'Transpose up').click();
  await expect(chip(page)).toHaveText('G → A▴');

  await page.getByRole('button', { name: 'Next song' }).click();
  await expect(page.locator('.song-header h1')).toHaveText('Other song');
  await expect(panel(page)).toHaveCount(0);
  await expect(chip(page)).toHaveText('Am▾');

  await page.getByRole('button', { name: 'Previous song' }).click();
  await expect(chip(page)).toHaveText('G → A▾');
  await page.goto('./#/song/plain');
  await expect(chip(page)).toHaveText('G → A▾');
});

// Rule (play mode): a swipe that starts on the panel does not change the song.
test('a swipe over the panel does not change the song', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'touch moves need the Chrome DevTools Protocol');
  await page.goto('./#/play/setlist/gig/plain');
  await chip(page).click();
  const box = await panel(page).boundingBox();
  const cdp = await page.context().newCDPSession(page);
  const at = (x) => [{ x, y: box.y + box.height / 2, id: 0 }];
  const start = box.x + box.width - 10;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(start) });
  for (let part = 1; part <= 5; part += 1) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(start - part * 30) });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await cdp.detach();
  await page.waitForTimeout(300);
  await expect(page.locator('.song-header h1')).toHaveText('Plain song');
  await expect(panel(page)).toBeVisible();
});

// Rule (columns): the longest line is measured on the transposed text.
test('columns are measured on the transposed text', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const text = ['C C C C C C', 'la', '', 'C C C C C C', 'la', '', 'C C C C C C', 'la'].join('\n');
  await inStore(page, 'songs', 'put', [record('wide', { key: 'C', text })]);
  await page.goto('./#/song/wide');
  await page.getByRole('button', { name: 'Columns' }).click();
  const width = () => page.locator('.song-sheet').evaluate((sheet) => sheet.getBoundingClientRect().width);
  const before = await width();
  await chip(page).click();
  await button(page, 'Transpose up').click();
  await expect(firstChords(page)).toHaveText('Db Db Db Db Db Db');
  expect(await width()).toBeGreaterThan(before * 1.3);
});

// Rule: every list keeps the key as written in a plain key chip.
test('lists keep the key as written', async ({ page }) => {
  await page.goto('./#/song/plain');
  await chip(page).click();
  await button(page, 'Transpose up').click();
  await expect(chip(page)).toHaveText('G → Ab▴');

  await page.goto('./');
  const row = page.locator('.song-row', { hasText: 'Plain song' });
  await expect(row.locator('.key-chip')).toHaveText('G');
  await expect(page.locator('[data-action="toggle-transpose"]')).toHaveCount(0);
  await page.goto('./#/setlist/gig');
  await expect(page.locator('.song-row', { hasText: 'Plain song' }).locator('.key-chip')).toHaveText('G');
});

// Rule: a song with the notation `unknown` keeps the plain chip and has no panel.
test('a song with the notation unknown has no transpose control', async ({ page }) => {
  await page.goto('./#/song/unknown');
  await expect(page.locator('.song-header .key-chip')).toHaveText('G');
  await expect(chip(page)).toHaveCount(0);
});

// UX: on a 320 px phone the open panel fits: no sideways scroll, the result on one line,
// Reset and Done side by side.
test('the open panel fits a 320 px phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await inStore(page, 'songs', 'put', [record('minor', { key: 'Ebm', text: 'Ebm\nla', transpose: 3 })]);
  await page.goto('./#/song/minor');
  await chip(page).click();
  await expect(panel(page)).toContainText('Ebm → F#m');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  const keys = await panel(page).locator('.transpose-panel__keys').boundingBox();
  expect(keys.height).toBeLessThan(30);
  const reset = await button(page, 'Reset to Ebm').boundingBox();
  const done = await button(page, 'Done').boundingBox();
  expect(Math.abs(reset.y + reset.height / 2 - (done.y + done.height / 2))).toBeLessThan(4);
  expect(done.x + done.width).toBeLessThanOrEqual(320 - 16 + 1);
  const step = await button(page, 'Transpose up').boundingBox();
  expect([step.width, step.height]).toEqual([72, 64]);
});
