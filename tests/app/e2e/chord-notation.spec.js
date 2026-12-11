// Chord notation in the display (product spec songs.md, "Chord notation (M010)"): with
// the setting chosen, the song text of both formats, the key chip and the transpose
// panel of the Song view and play mode, and the key chip of every list (Songs, Setlist,
// Choose songs, Export songs) show the chords in that notation; a transposed song is
// converted after the transposition; songs with the notation `unknown`, the song form
// and the unreadable chords panel stay as written; Back from Settings shows the Songs
// screen in the new notation with its search text and scroll position. The converter's
// rules are unit-tested (unit/chord-notation.test.js).

import { test, expect } from '@playwright/test';
import { inStore } from '../stored.js';

const TIME = '2026-12-01T10:00:00.000Z';
const record = (id, changes = {}) => ({
  id, title: `Song ${id}`, artist: 'Band', key: 'Hm', format: 'plain', notation: 'german',
  text: 'Hm      B   Bb\nla la la', createdAt: TIME, updatedAt: TIME, ...changes,
});
const SONGS = [
  record('german', { title: 'A german song' }),
  record('international', { title: 'An international song', key: 'Bb', notation: 'international', text: 'Bb    F/Bb  E/B  H\nla la la' }),
  record('chordpro', { title: 'A chordpro song', format: 'chordpro', key: 'H', text: '[H]la [(B)]la [Intro]la' }),
  record('moved', { title: 'A moved song', key: 'C', text: 'C   F   G\nla la la', transpose: 3 }),
  record('unknown', { title: 'An unknown song', notation: 'unknown' }),
];
const SETLIST = { id: 'gig', name: 'Gig', songIds: SONGS.map((song) => song.id), createdAt: TIME, updatedAt: TIME };

const chooseNotation = (page, value) => page.evaluate((stored) => localStorage.setItem('setlist.chordNotation', stored), value);
const keyChips = (page) => page.locator('.key-chip');
const chip = (page) => page.locator('[data-action="toggle-transpose"], .song-header .key-chip').first();
const chordLines = (page) => page.locator('.chord-line');

test.beforeEach(async ({ page }) => {
  await page.goto('./');
  await inStore(page, 'songs', 'clear');
  await inStore(page, 'songs', 'put', SONGS);
  await inStore(page, 'setlists', 'put', [SETLIST]);
});

// Rules (What is converted, Where): the Song view and play mode show the converted text, key
// chip and panel; the song form and the unreadable chords panel stay as written. The
// variants of the conversion are unit-tested.
test('the Song view shows a german song in International notation', async ({ page }) => {
  await chooseNotation(page, 'international');
  await page.goto('./#/song/german');
  await expect(chordLines(page)).toHaveText(['Bm      Bb  Bb']);
  await expect(chip(page)).toHaveText('Bm▾');
  await chip(page).click();
  await expect(page.getByRole('group', { name: 'Transpose' })).toContainText('Bm');
  await expect(page.getByRole('button', { name: 'Reset to Bm' })).toBeDisabled();

  // The ambiguous Bb is marked and listed as written; the converted B → Bb is not marked.
  await expect(page.locator('.unreadable-chord')).toHaveText(['Bb']);
  await page.locator('[data-action="toggle-unreadable"]').click();
  await expect(page.locator('.unreadable-panel').getByRole('listitem')).toHaveText(['Bb']);

  // The song form shows the text and the key as written.
  await page.goto('./#/song/german/edit');
  await expect(page.getByLabel('Key', { exact: true })).toHaveValue('Hm');
  await expect(page.getByLabel('Text', { exact: true })).toHaveValue('Hm      B   Bb\nla la la');

  // Play mode uses the same stage: the text, the key chip and the panel converted, also after a move.
  await test.step('play mode shows the songs in the chosen notation', async () => {
    await page.goto('./#/play/setlist/gig/german');
    await expect(chordLines(page)).toHaveText(['Bm      Bb  Bb']);
    await expect(chip(page)).toHaveText('Bm▾');
    await page.getByRole('button', { name: 'Next song' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('An international song');
    await expect(chordLines(page)).toHaveText(['Bb    F/Bb  E/B  H']); // already International
    await page.getByRole('button', { name: 'Next song' }).click();
    await expect(page.locator('.chordpro-chord')).toHaveText(['B', '(Bb)', 'Intro']);
    await page.getByRole('button', { name: 'Next song' }).click();
    await expect(chip(page)).toHaveText('C → Eb▾');
    await chip(page).click();
    await expect(page.getByRole('button', { name: 'Reset to C' })).toBeEnabled();
  });
});

// Rule (Where): Back from Settings shows the Songs screen in the new notation, with its
// search text and scroll position as they were.
test('Back from Settings shows the list in the new notation with its scroll position', async ({ page }) => {
  await test.step('the key chips of every list follow the setting', async () => {
    // By title: A chordpro (H), A german (Hm), A moved (C), An international (Bb), An unknown (Hm).
    const byTitle = { 'as-written': ['H', 'Hm', 'C', 'Bb', 'Hm'], international: ['B', 'Bm', 'C', 'Bb', 'Hm'], german: ['H', 'Hm', 'C', 'B', 'Hm'] };
    // In the setlist: german, international, chordpro, moved, unknown.
    const bySetlist = { 'as-written': ['Hm', 'Bb', 'H', 'C', 'Hm'], international: ['Bm', 'Bb', 'B', 'C', 'Hm'], german: ['Hm', 'B', 'H', 'C', 'Hm'] };
    const lists = [['./', byTitle], ['./#/setlist/gig', bySetlist], ['./#/setlist/gig/add', byTitle], ['./#/export', byTitle]];
    for (const notation of ['as-written', 'international', 'german']) {
      await chooseNotation(page, notation);
      for (const [address, keys] of lists) {
        await page.goto(address);
        await expect(keyChips(page), `${notation} ${address}`).toHaveText(keys[notation]);
      }
    }
  });
  await chooseNotation(page, 'as-written');

  const many = Array.from({ length: 14 }, (_, index) => record(`more-${index}`, { title: `Song ${String(index).padStart(2, '0')}` }));
  await inStore(page, 'songs', 'put', many);
  await page.setViewportSize({ width: 390, height: 400 });
  await page.goto('./');
  await page.getByRole('searchbox', { name: 'Search songs' }).fill('song');
  await expect(keyChips(page).first()).toHaveText('H');
  await page.evaluate(() => window.scrollTo(0, 120));

  // Settings… from the More menu with the keys; the scroll position is read when the
  // list is left (the open menu may scroll it).
  await page.getByRole('button', { name: 'More' }).evaluate((button) => button.focus({ preventScroll: true }));
  await page.keyboard.press('Enter');
  await page.keyboard.press('End');
  await page.keyboard.press('ArrowUp'); // Settings… is the item before About Setlist
  await expect(page.getByRole('menuitem', { name: 'Settings…' })).toBeFocused();
  const scroll = await page.evaluate(() => window.scrollY);
  expect(scroll).toBeGreaterThan(0);
  await page.keyboard.press('Enter');
  await page.locator('#settings-chords input[value="international"]').check();
  await page.getByRole('button', { name: 'Back', exact: true }).click();

  await expect(page.getByRole('heading', { name: 'Songs', exact: true })).toBeVisible();
  await expect(page.getByRole('searchbox', { name: 'Search songs' })).toHaveValue('song');
  await expect(page.locator('.song-row', { hasText: 'A german song' }).locator('.key-chip')).toHaveText('Bm');
  await expect(page.locator('.song-row', { hasText: 'Song 00' }).locator('.key-chip')).toHaveText('Bm');
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(scroll);
});
