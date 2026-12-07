// German spelled names (product spec songs.md, "Chord notation (M10)", German spelled
// names; T-089): `Es`, `Fis` and the others are chords in a `plain` chord line and in
// the brackets of a `chordpro` song, whatever the setting; shown as written with *As
// written* and with `b` and `#` with International or German, in the Song view and in
// play mode, with the key chip; a line with other words stays lyrics; `[Fis]` is not an
// unreadable chord. The rules of the pattern and the converter are unit-tested
// (unit/chord-name.test.js, unit/chords.test.js, unit/chord-notation.test.js).

import { test, expect } from '@playwright/test';
import { inStore } from '../stored.js';

const TIME = '2026-12-01T10:00:00.000Z';
const SONGS = [
  {
    id: 'plain', title: 'A plain song', artist: 'Band', key: 'Es', format: 'plain', notation: 'german',
    text: 'Es    Fismi7  B\nEs ist ein Ros entsprungen\nAs  Gis/Dis', createdAt: TIME, updatedAt: TIME,
  },
  {
    id: 'chordpro', title: 'A chordpro song', artist: 'Band', key: 'Fis', format: 'chordpro', notation: 'international',
    text: '[Fis]la [Cis7]la [(Ais)]la', createdAt: TIME, updatedAt: TIME,
  },
];
const SETLIST = { id: 'gig', name: 'Gig', songIds: SONGS.map((song) => song.id), createdAt: TIME, updatedAt: TIME };

const chooseNotation = (page, value) => page.evaluate((stored) => localStorage.setItem('setlist.chordNotation', stored), value);
const chip = (page) => page.locator('[data-action="toggle-transpose"]').first();
const chordLines = (page) => page.locator('.chord-line');
const bracketChords = (page) => page.locator('.chordpro-chord');

// What each setting shows: the plain song's chord lines and key, the chordpro song's chords and key.
const SHOWN = {
  'as-written': { lines: ['Es    Fismi7  B', 'As  Gis/Dis'], key: 'Es', brackets: ['Fis', 'Cis7', '(Ais)'], chordproKey: 'Fis' },
  international: { lines: ['Eb    F#mi7   Bb', 'Ab  G#/D#'], key: 'Eb', brackets: ['F#', 'C#7', '(A#)'], chordproKey: 'F#' },
  german: { lines: ['Eb    F#mi7   B', 'Ab  G#/D#'], key: 'Eb', brackets: ['F#', 'C#7', '(A#)'], chordproKey: 'F#' },
};

test.beforeEach(async ({ page }) => {
  await page.goto('./');
  await inStore(page, 'songs', 'clear');
  await inStore(page, 'songs', 'put', SONGS);
  await inStore(page, 'setlists', 'put', [SETLIST]);
});

for (const [notation, shown] of Object.entries(SHOWN)) {
  test(`the Song view shows spelled names with ${notation}`, async ({ page }) => {
    await chooseNotation(page, notation);
    await page.goto('./#/song/plain');
    await expect(chordLines(page)).toHaveText(shown.lines);
    await expect(page.getByText('Es ist ein Ros entsprungen')).not.toHaveClass(/chord-line/);
    await expect(chip(page)).toHaveText(`${shown.key}▾`);

    await page.goto('./#/song/chordpro');
    await expect(bracketChords(page)).toHaveText(shown.brackets);
    await expect(chip(page)).toHaveText(`${shown.chordproKey}▾`);
    // Spelled names are chords, not unreadable ones: no mark, no warning.
    await expect(page.locator('.unreadable-chord')).toHaveCount(0);
    await expect(page.locator('[data-action="toggle-unreadable"]')).toHaveCount(0);
  });

  test(`play mode shows spelled names with ${notation}`, async ({ page }) => {
    await chooseNotation(page, notation);
    await page.goto('./#/play/setlist/gig/plain');
    await expect(chordLines(page)).toHaveText(shown.lines);
    await page.getByRole('button', { name: 'Next song' }).click();
    await expect(bracketChords(page)).toHaveText(shown.brackets);
  });
}

// Rule: spelled names move with the transposition and are written with letter names.
test('a transposed song moves its spelled names', async ({ page }) => {
  await chooseNotation(page, 'as-written');
  await page.goto('./#/song/plain');
  await chip(page).click();
  await page.getByRole('button', { name: 'Transpose up' }).click();
  await page.getByRole('button', { name: 'Transpose up' }).click();
  // Es +2 is F, written with flats; B (B flat in a german song) +2 is C; Gis/Dis +2 is B/F (B flat).
  await expect(chordLines(page)).toHaveText(['F     Abmi7   C', 'B   B/F']);
});
