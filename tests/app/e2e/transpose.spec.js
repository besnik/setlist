// Transpose in the Song view and play mode (product spec songs.md, Transpose, What
// transposing changes and "Transpose panel (T-098)"; play-mode.md, Font size and screen
// lock): the key chip opens the panel inline in the song header; −1 / +1 and Reset save
// the song's transposition at once and the chords follow; Done and Escape close the
// panel; the transposition is remembered, shared with play mode and kept by the song
// form. The rules of the panel (wrap at ±11, Reset, no control for `unknown`) and the
// lists keeping the key as written are unit-tested (unit/transpose-panel.test.js).

import { test, expect } from '@playwright/test';
import { inStore } from '../stored.js';

const TIME = '2026-12-01T10:00:00.000Z';
const record = (id, changes = {}) => ({
  id, title: `Song ${id}`, artist: 'Band', key: 'G', format: 'plain', notation: 'international',
  text: 'G     C   D\nAmazing grace', createdAt: TIME, updatedAt: TIME, ...changes,
});
const SONGS = [
  record('plain', { title: 'Plain song' }),
  record('other', { title: 'Other song', key: 'Am', text: 'Am  E\nla la' }),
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

// Rules: the key chip is a button with a down arrow; it opens the panel in the song header (the
// focus stays on it) and turns the arrow up (aria-expanded; T-151); the chip again or Done closes it; Escape inside the
// panel closes only the panel and returns the focus to the chip.
test('the key chip opens and closes the transpose panel', async ({ page }) => {
  await page.goto('./#/song/plain');
  await expect(chip(page)).toHaveText('G');
  await expect(chip(page)).toHaveAttribute('aria-expanded', 'false');
  await expect(chip(page)).toHaveAttribute('aria-expanded', 'false');
  await expect(panel(page)).toHaveCount(0);

  await chip(page).click();
  await expect(panel(page)).toBeVisible();
  await expect(chip(page)).toHaveText('G');
  await expect(chip(page)).toHaveAttribute('aria-expanded', 'true');
  await expect(chip(page)).toHaveAttribute('aria-expanded', 'true');
  await expect(chip(page)).toBeFocused();
  await expect(panel(page)).toContainText('original key');
  await expect(button(page, 'Reset to G')).toBeDisabled();

  await chip(page).click();
  await expect(panel(page)).toHaveCount(0);
  await expect(chip(page)).toHaveText('G');
  await expect(chip(page)).toHaveAttribute('aria-expanded', 'false');

  await chip(page).click();
  await button(page, 'Done').click();
  await expect(panel(page)).toHaveCount(0);
  await expect(chip(page)).toBeFocused();

  // Keyboard: Tab order chip, −1, +1, Reset (disabled: skipped), Done (in the Song view
  // Add to setlist at the end of the artist row comes after the chip; T-151); Escape
  // closes the panel only. Enter presses a button only when Tab reached it after the last tap
  // (keyboard-and-pedal.md), so the way starts with Tab, back to the chip.
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await expect(chip(page)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(panel(page)).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Add to setlist' })).toBeFocused();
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
  await expect(page.getByRole('heading', { name: 'Songs', exact: true })).toBeVisible();

  // −1 / +1 move one semitone and every chord follows, keeping its column; the chip and the
  // result show "<original> → <new>"; past ±11 the transposition is 0 again (unit-tested).
  await test.step('−1 and +1 move the chords', async () => {
    await page.goto('./#/song/plain');
    await chip(page).click();
    await button(page, 'Transpose up').click();
    await expect(chip(page)).toHaveText('G → Ab');
    await expect(chip(page)).toHaveAttribute('aria-expanded', 'true');
    await expect(chip(page)).toHaveClass(/key-chip--transposed/);
    await expect(panel(page)).toContainText('G → Ab');
    await expect(panel(page)).toContainText('+1 semitone');
    await expect(firstChords(page)).toHaveText('Ab    Db  Eb');
    await expect(button(page, 'Transpose up')).toBeFocused();

    await button(page, 'Transpose down').click();
    await button(page, 'Transpose down').click();
    await expect(chip(page)).toHaveText('G → F#');
    await expect(chip(page)).toHaveAttribute('aria-expanded', 'true');
    await expect(panel(page)).toContainText('−1 semitone');
    await expect(firstChords(page)).toHaveText('F#    B   C#');
  });

  // Play mode: the same chip and panel; the transposition is the song's own; the panel
  // closes when another song shows.
  await test.step('play mode shows the same transposition and closes the panel on another song', async () => {
    await page.goto('./#/play/setlist/gig/plain');
    await expect(chip(page)).toHaveText('G → F#');
    await expect(chip(page)).toHaveAttribute('aria-expanded', 'false');
    await expect(firstChords(page)).toHaveText('F#    B   C#');
    await chip(page).click();
    await button(page, 'Transpose up').click();
    await button(page, 'Transpose up').click();
    await expect(chip(page)).toHaveText('G → Ab');
    await expect(chip(page)).toHaveAttribute('aria-expanded', 'true');

    await page.getByRole('button', { name: 'Next song' }).click();
    await expect(page.locator('.song-header h1')).toHaveText('Other song');
    await expect(panel(page)).toHaveCount(0);
    await expect(chip(page)).toHaveText('Am');
    await expect(chip(page)).toHaveAttribute('aria-expanded', 'false');

    await page.getByRole('button', { name: 'Previous song' }).click();
    await expect(chip(page)).toHaveText('G → Ab');
    await expect(chip(page)).toHaveAttribute('aria-expanded', 'false');
    await page.goto('./#/song/plain');
    await expect(chip(page)).toHaveText('G → Ab');
    await expect(chip(page)).toHaveAttribute('aria-expanded', 'false');
  });

  // Columns are measured on the transposed text: a longer line makes the sheet wider.
  await test.step('columns are measured on the transposed text', async () => {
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
});

// Rules: the transposition is saved at every tap (each starts from the one before), with the
// time of the last edit; it stays across a reload; the song form shows the text as written
// and Save keeps it. Taps follow one another as the person taps; no test of how fast they are.
test('the transposition is saved and kept by the song form', async ({ page }) => {
  await page.goto('./#/song/plain');
  await chip(page).click();
  await test.step('every tap is saved', async () => {
    for (let tap = 0; tap < 3; tap += 1) await button(page, 'Transpose up').click();
    await expect(chip(page)).toHaveText('G → Bb');
    await expect(chip(page)).toHaveAttribute('aria-expanded', 'true');
    await expect(async () => expect((await stored(page, 'plain')).transpose).toBe(3)).toPass();
  });
  for (let tap = 0; tap < 4; tap += 1) await button(page, 'Transpose down').click();
  await expect(chip(page)).toHaveText('G → F#');
  await expect(chip(page)).toHaveAttribute('aria-expanded', 'true');
  await expect(async () => expect((await stored(page, 'plain')).transpose).toBe(-1)).toPass();
  const saved = await stored(page, 'plain');
  expect(saved.transpose).toBe(-1);
  expect(saved.updatedAt > TIME).toBe(true);
  expect(saved.text).toBe(SONGS[0].text);
  expect(saved.key).toBe('G');

  await page.reload();
  await expect(chip(page)).toHaveText('G → F#');
  await expect(chip(page)).toHaveAttribute('aria-expanded', 'false');
  await expect(panel(page)).toHaveCount(0); // the panel is not remembered
  await expect(firstChords(page)).toHaveText('F#    B   C#');

  await page.getByRole('link', { name: 'Edit song' }).click();
  await expect(page.getByLabel('Text', { exact: true })).toHaveValue(SONGS[0].text);
  await expect(page.getByLabel('Key', { exact: true })).toHaveValue('G');
  await page.getByLabel('Title', { exact: true }).fill('Plain song again');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.locator('.song-header h1')).toHaveText('Plain song again');
  await expect(chip(page)).toHaveText('G → F#');
  await expect(chip(page)).toHaveAttribute('aria-expanded', 'false');
  expect((await stored(page, 'plain')).transpose).toBe(-1);
});
