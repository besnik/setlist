// Unsaved changes (product spec songs.md, "Manage songs (M005)": Unsaved changes,
// Simpler leave): with changes, Cancel and Escape ask first; Keep editing keeps the form
// and its address, Discard goes back. Back, the Android back gesture (the same history
// step), a typed address and a link leave at once and keep the fields as a draft, which
// the same form offers when it opens again. Without changes nothing asks. A reload with
// changes gets the browser's question. Escape takes the same way as Cancel and a typed
// address the same as Back, so they are tested through those.

import { test, expect } from '@playwright/test';
import { inStore } from '../stored.js';

const GRACE = 'sample-amazing-grace';
const field = (page, label) => page.getByLabel(label, { exact: true });
const question = (page) => page.getByRole('dialog', { name: 'Discard changes?' });
const draftQuestion = (page) => page.getByRole('dialog', { name: 'Unsaved changes' });
const songsHeading = (page) => page.getByRole('heading', { name: 'Songs' });
const newHeading = (page) => page.getByRole('heading', { name: 'New song' });
const hash = (page) => page.evaluate(() => location.hash);
const storedSongs = (page) => inStore(page, 'songs', 'getAll');

// Opens the add form from the Songs screen.
async function openNewForm(page) {
  await page.goto('./');
  await expect(page.getByText('11 songs')).toBeVisible();
  await page.getByRole('link', { name: 'Add song' }).click();
  await expect(newHeading(page)).toBeVisible();
}

// Rule: given no unsaved changes, leaving asks nothing — also after typing and
// removing the same text.
test('without changes, Cancel leaves the form without asking', async ({ page }) => {
  await openNewForm(page);
  await field(page, 'Title').fill('Draft');
  await field(page, 'Title').fill('');
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(songsHeading(page)).toBeVisible();
  await expect(question(page)).toHaveCount(0);
});

// Rule: given unsaved changes, Cancel asks; Keep editing keeps the form as it was with
// the form's address; Discard then goes back, unsaved. A held Escape asks once: its
// repeats do not close the question it opened (keyboard-and-pedal.md, T-234).
test('with changes, Cancel asks: Keep editing stays, Discard leaves', async ({ page }) => {
  await openNewForm(page);
  await field(page, 'Title').fill('Draft');
  await field(page, 'Text').fill('[G]la la');
  const cancel = page.getByRole('button', { name: 'Cancel' });

  await cancel.click();
  await expect(question(page)).toBeVisible();
  await expect(question(page).getByRole('button', { name: 'Keep editing' })).toBeFocused();
  await question(page).getByRole('button', { name: 'Keep editing' }).click();
  await expect(question(page)).toBeHidden();
  await expect(field(page, 'Title')).toHaveValue('Draft');
  await expect(field(page, 'Text')).toHaveValue('[G]la la');
  expect(await hash(page)).toBe('#/new');

  await page.keyboard.down('Escape');
  await expect(question(page)).toBeVisible();
  await page.keyboard.down('Escape'); // a repeat of the held key
  await page.keyboard.up('Escape');
  await expect(question(page)).toBeVisible();
  await question(page).getByRole('button', { name: 'Discard' }).click();
  await expect(songsHeading(page)).toBeVisible();
  await expect(page.getByText('11 songs')).toBeVisible();
  expect(await storedSongs(page)).toHaveLength(11);
});

// Rules (Simpler leave): Back with changes leaves at once, also with a help open (it
// closes), and keeps the fields as a draft; the same form opened again asks, with
// Continue editing focused: it keeps the draft; Discard shows the stored song; a form
// left without changes keeps no draft. Nothing is saved to the song.
test('Back keeps the changes as a draft that the form offers again', async ({ page }) => {
  await page.goto(`./#/song/${GRACE}`);
  const edit = page.getByRole('link', { name: 'Edit song' });
  const help = page.getByRole('dialog', { name: 'Format' });
  await edit.click();
  await field(page, 'Key').fill('A');
  await page.getByRole('button', { name: 'Help: Format' }).click();
  await expect(help).toBeVisible();
  await page.goBack();
  await expect(help).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Amazing Grace' })).toBeVisible();
  await expect(question(page)).toHaveCount(0);
  expect((await storedSongs(page)).find((song) => song.id === GRACE).key).toBe('G');

  await edit.click();
  await expect(draftQuestion(page)).toBeVisible();
  const keep = draftQuestion(page).getByRole('button', { name: 'Continue editing' });
  await expect(keep).toBeFocused();
  await keep.click();
  await expect(field(page, 'Key')).toHaveValue('A');

  await page.goBack();
  await edit.click();
  await draftQuestion(page).getByRole('button', { name: 'Discard' }).click();
  await expect(field(page, 'Key')).toHaveValue('G');

  await page.goBack(); // no changes: no draft
  await edit.click();
  await expect(field(page, 'Key')).toHaveValue('G');
  await expect(draftQuestion(page)).toBeHidden();
});

// Rule: given unsaved changes, reloading or closing the tab gets the browser's own
// question; without changes it does not.
test('closing the tab with changes gets the browser question', async ({ page }) => {
  await openNewForm(page);
  const asked = [];
  page.on('dialog', (dialog) => {
    asked.push(dialog.type());
    dialog.accept();
  });
  await page.getByRole('button', { name: 'Cancel' }).click(); // no changes
  await page.getByRole('link', { name: 'Add song' }).click();
  await field(page, 'Title').click();
  await page.keyboard.type('Draft'); // a real key press: browsers ask only after one
  await page.reload();
  expect(asked).toEqual(['beforeunload']);
  await expect(newHeading(page)).toBeVisible();
  await field(page, 'Title').click();
  await page.keyboard.type('x');
  await page.keyboard.press('Backspace'); // no changes again
  await page.reload();
  expect(asked).toEqual(['beforeunload']);
});
