// Edit the current song from play mode (product spec play-mode.md: Edit the current
// song, Close): Edit opens the song's form; Save goes back to the same song at the same
// place, the form not left in the history; Delete song moves on to the next song; Back
// after the delete leaves play mode as usual.
// Which song shows after a delete (the next, else the one before, else none) is
// unit-tested (songAfterDelete in setlists.test.js); Cancel and Escape go back by the
// same code as Save (song-form-screen.js), and Escape after the discard question is in
// unsaved-changes.spec.js.

import { test, expect } from '@playwright/test';

const SAMPLE = 'sample-setlist';
const playHash = (songId, id = SAMPLE) => `#/play/setlist/${encodeURIComponent(id)}/${encodeURIComponent(songId)}`;

const hash = (page) => page.evaluate(() => location.hash);
const title = (page) => page.locator('.song-header h1');
const count = (page) => page.locator('.play-bar__count');
const nextLine = (page) => page.locator('.play-bar__next');
const next = (page) => page.getByRole('button', { name: 'Next song' });
const previous = (page) => page.getByRole('button', { name: 'Previous song' });
const closeButton = (page) => page.getByRole('button', { name: 'Close' });
const editLink = (page) => page.getByRole('link', { name: 'Edit song' });
const field = (page, label) => page.getByLabel(label, { exact: true });
const formHeading = (page) => page.getByRole('heading', { name: 'Edit song' });
const setlistHeading = (page) => page.getByRole('heading', { name: 'Sample setlist' });

// The song shown, as [title, position, next line].
const shown = async (page) => [await title(page).textContent(), await count(page).textContent(), await nextLine(page).textContent()];
// Waits until play mode shows this song, as [title, position, next line].
const expectShown = (page, expected) => expect.poll(() => shown(page)).toEqual(expected);

// Opens a screen of the app, then play mode at this address as a new history entry
// (as the Play pill and a setlist row do).
async function play(page, from, target) {
  await page.goto(`./${from}`);
  await expect(page.locator('main h1').first()).toBeVisible();
  await page.evaluate((address) => { location.hash = address; }, target);
  await expect(next(page)).toBeVisible();
}

// Opens the current song's edit form from play mode.
async function edit(page) {
  await editLink(page).click();
  await expect(formHeading(page)).toBeVisible();
}

// Taps Delete song in the form and confirms.
async function deleteSong(page) {
  await page.getByRole('button', { name: 'Delete song' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
}

// Rules (Edit the current song): Edit opens the song form of the current song; Save
// shows the same song at the same place with the changes, the form not left in the
// history, so × then ends play mode back to the Setlist screen.
test('Save shows the same song with the changes, then × closes as usual', async ({ page }) => {
  await play(page, `#/setlist/${SAMPLE}`, playHash('sample-greensleeves'));
  await edit(page);
  expect(await hash(page)).toBe('#/song/sample-greensleeves/edit');

  await field(page, 'Artist').fill('Henry VIII');
  await page.getByRole('button', { name: 'Save' }).click();
  await expectShown(page, ['Greensleeves', '2 / 4', 'Next: House of the Rising Sun']);
  await expect(page.locator('.song-header')).toContainText('Henry VIII');
  expect(await hash(page)).toBe(playHash('sample-greensleeves'));

  await closeButton(page).click();
  await expect(setlistHeading(page)).toBeVisible();
  expect(await hash(page)).toBe(`#/setlist/${SAMPLE}`);
});

// Rules (Edit the current song): Delete song shows the song after the deleted one, the
// position counting without it; Back then leaves play mode to where it was started.
test('Delete moves on to the next song, then Back leaves play mode', async ({ page }) => {
  await play(page, `#/setlist/${SAMPLE}`, playHash('sample-greensleeves'));
  await edit(page);
  await deleteSong(page);

  await expectShown(page, ['House of the Rising Sun', '2 / 3', 'Next: When the Saints Go Marching In']);
  expect(await hash(page)).toBe(playHash('sample-house-of-the-rising-sun'));
  await previous(page).click();
  await expectShown(page, ['Amazing Grace', '1 / 3', 'Next: House of the Rising Sun']);

  await page.goBack();
  await expect(setlistHeading(page)).toBeVisible();
  expect(await hash(page)).toBe(`#/setlist/${SAMPLE}`);
});
