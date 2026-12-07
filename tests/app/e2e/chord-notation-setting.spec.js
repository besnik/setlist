// Chord notation setting (product spec settings.md, "Chord notation (M10)"; UX
// "Settings screen"): the Chords section is the first on the Settings screen, with the
// radio choice of three values, their texts and the note; As written by default; the
// whole row chooses a value; the choice is saved at once and kept across a reload; a
// stored value that is not valid shows As written; it fits a 320 px phone. Reset data
// keeping it: reset-data.spec.js.

import { test, expect } from '@playwright/test';

const group = (page) => page.getByRole('group', { name: 'Chord notation' });
const radio = (page, name) => page.getByRole('radio', { name, exact: true });
const stored = (page) => page.evaluate(() => localStorage.getItem('setlist.chordNotation'));

const CHOICES = [
  ['As written', 'Chords as typed in each song.'],
  ['International — B, Bb', 'Songs in German notation show H as B and B as Bb.'],
  ['German — H, B', 'Songs in International notation show B as H and Bb as B.'],
];
const NOTE = 'Songs keep their own notation; only the display changes. Songs with notation Not sure are always shown as written.';

// Rules (Chord notation): the first section, Chords, holds the choice with the three
// values in order, each with its text, and the note below; As written is chosen.
test('the Chords section shows the three values, As written chosen', async ({ page }) => {
  await page.goto('./#/settings');
  await expect(page.getByRole('heading', { level: 2 })).toHaveText(['Chords', 'Play mode', 'Data']);
  await expect(group(page)).toBeVisible();
  const radios = group(page).getByRole('radio');
  await expect(radios).toHaveCount(3);
  for (const [index, [label, text]] of CHOICES.entries()) {
    await expect(radios.nth(index)).toHaveAccessibleName(label);
    await expect(radios.nth(index)).toHaveAccessibleDescription(text);
  }
  await expect(radio(page, 'As written')).toBeChecked();
  await expect(page.locator('#settings-chords')).toContainText(NOTE);
  expect(await stored(page)).toBeNull();
});

// Rules: the choice is saved as soon as a value is chosen (a tap on its text below the
// label chooses it too) and is kept across a reload.
test('a choice is saved at once and kept after a reload', async ({ page }) => {
  await page.goto('./#/settings');
  await page.getByText(CHOICES[2][1]).click();
  await expect(radio(page, 'German — H, B')).toBeChecked();
  await expect.poll(() => stored(page)).toBe('german');
  await page.reload();
  await expect(radio(page, 'German — H, B')).toBeChecked();

  // With the keys too: the arrow moves the choice within the group.
  await radio(page, 'German — H, B').focus();
  await page.keyboard.press('ArrowUp');
  await expect(radio(page, 'International — B, Bb')).toBeChecked();
  await expect.poll(() => stored(page)).toBe('international');
  await page.reload();
  await expect(radio(page, 'International — B, Bb')).toBeChecked();

  await radio(page, 'As written').click();
  await expect.poll(() => stored(page)).toBe('as-written');
  await page.reload();
  await expect(radio(page, 'As written')).toBeChecked();
});

// Rule: a stored value that is not one of the three shows As written.
test('a stored value that is not valid shows As written', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => localStorage.setItem('setlist.chordNotation', 'unknown'));
  await page.goto('./#/settings');
  await expect(radio(page, 'As written')).toBeChecked();
  await expect(group(page).getByRole('radio', { checked: true })).toHaveCount(1);
});

// Design (Self-check): on a 320 px phone the page does not scroll sideways, every row
// is at least 44 px high and inside the card, the labels are not cut off.
test('the Chords section fits a 320 px phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('./#/settings');
  await expect(group(page)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  const card = await page.locator('#settings-chords').boundingBox();
  const rows = page.locator('#settings-chords .radio-choice');
  await expect(rows).toHaveCount(3);
  for (let index = 0; index < 3; index += 1) {
    const box = await rows.nth(index).boundingBox();
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.x).toBeGreaterThanOrEqual(card.x);
    expect(box.x + box.width).toBeLessThanOrEqual(card.x + card.width + 0.5);
  }
  const cut = await page.locator('.settings-choice__label').evaluateAll(
    (labels) => labels.filter((label) => label.scrollWidth > label.clientWidth).length,
  );
  expect(cut).toBe(0);
});
