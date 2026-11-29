// Edit the current song from play mode (product spec play-mode.md: Edit the current
// song, Close): Edit opens the song's form; Save (with or without changes) and Cancel
// go back to the same song at the same place, the form not left in the history; an
// edited song no longer matching the search stays at its title-order place until the
// user moves on, and after a reload the song list shows; Delete song moves on to the
// next song, or the one before at the last song, or ends play mode at the only song;
// Back after the delete leaves play mode as usual.

import { test, expect } from '@playwright/test';

const SAMPLE = 'sample-setlist';
const times = { createdAt: '2026-11-01T09:00:00.000Z', updatedAt: '2026-11-01T09:00:00.000Z' };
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
// (as the Play buttons and a setlist row do).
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

// Rule (Edit the current song): Save without changes shows the same song again; Back
// then ends play mode.
test('Save without changes shows the same song, then Back closes', async ({ page }) => {
  await play(page, `#/setlist/${SAMPLE}`, playHash('sample-house-of-the-rising-sun'));
  await edit(page);
  await page.getByRole('button', { name: 'Save' }).click();
  await expectShown(page, ['House of the Rising Sun', '3 / 4', 'Next: When the Saints Go Marching In']);

  await page.goBack();
  await expect(setlistHeading(page)).toBeVisible();
  expect(await hash(page)).toBe(`#/setlist/${SAMPLE}`);
});

// Rule (Edit the current song): Cancel, and Escape after the discard question, show
// the same song again, unchanged; Escape then ends play mode.
test('Cancel and Escape show the same song again', async ({ page }) => {
  await play(page, `#/setlist/${SAMPLE}`, playHash('sample-greensleeves'));
  await edit(page);
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expectShown(page, ['Greensleeves', '2 / 4', 'Next: House of the Rising Sun']);

  await edit(page);
  await field(page, 'Title').fill('Typed, not saved');
  await page.keyboard.press('Escape');
  await page.getByRole('dialog', { name: 'Discard changes?' }).getByRole('button', { name: 'Discard' }).click();
  await expectShown(page, ['Greensleeves', '2 / 4', 'Next: House of the Rising Sun']);

  await page.keyboard.press('Escape');
  await expect(setlistHeading(page)).toBeVisible();
});

// Rule (Edit the current song): given the song list is played with a search text and
// the edit makes the song no longer match, play mode still shows it at its title-order
// place among the matching songs; Previous and Next continue from there, and once the
// user moved on it is no longer in the queue. After a reload of its address the Songs
// screen shows, with the search text.
test('an edited song no longer matching the search stays until the user moves on', async ({ page }) => {
  // "trad" matches every sample song but Tichá noc: 6 songs.
  await play(page, '', '#/play/songs/sample-greensleeves?q=trad');
  await expectShown(page, ['Greensleeves', '3 / 6', 'Next: House of the Rising Sun']);
  await edit(page);
  await field(page, 'Title').fill('Zebra');
  await field(page, 'Artist').fill('Anonymous');
  await page.getByRole('button', { name: 'Save' }).click();

  // Its new title sorts last.
  await expectShown(page, ['Zebra', '6 / 6', 'End of list']);
  await expect(next(page)).toHaveAttribute('aria-disabled', 'true');
  expect(await hash(page)).toBe('#/play/songs/sample-greensleeves?q=trad');
  await previous(page).click();
  await expectShown(page, ['When the Saints Go Marching In', '5 / 5', 'End of list']);

  // Back on its address after a reload: the rule for a song not in the queue.
  await page.goto('./#/play/songs/sample-greensleeves?q=trad');
  await expect(page.getByRole('heading', { name: 'Songs' })).toBeVisible();
  await expect(page.getByRole('searchbox', { name: 'Search songs' })).toHaveValue('trad');
});

// Rule (Edit the current song): Next from the kept song moves on from its place.
test('Next from an edited song no longer matching continues from its place', async ({ page }) => {
  await play(page, '', '#/play/songs/sample-amazing-grace?q=trad');
  await edit(page);
  await field(page, 'Artist').fill('John Newton');
  await page.getByRole('button', { name: 'Save' }).click();
  await expectShown(page, ['Amazing Grace', '2 / 6', 'Next: Greensleeves']);
  await next(page).click();
  await expectShown(page, ['Greensleeves', '2 / 5', 'Next: House of the Rising Sun']);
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

// Rule (Edit the current song): given the deleted song was the last one, the song
// before it shows; in the song list as well.
test('Delete of the last song shows the one before it', async ({ page }) => {
  await play(page, `#/setlist/${SAMPLE}`, playHash('sample-when-the-saints'));
  await edit(page);
  await deleteSong(page);
  await expectShown(page, ['House of the Rising Sun', '3 / 3', 'End of setlist']);

  await play(page, '', '#/play/songs/sample-tancuj-tancuj-vykrucaj?q=trad');
  // When the Saints is gone: 5 songs match.
  await expectShown(page, ['Tancuj, tancuj, vykrúcaj', '5 / 5', 'End of list']);
  await edit(page);
  await deleteSong(page);
  await expectShown(page, ['House of the Rising Sun', '4 / 4', 'End of list']);
  expect(await hash(page)).toBe('#/play/songs/sample-house-of-the-rising-sun?q=trad');
});

// Rule (Edit the current song): given the deleted song was the only one, play mode
// ends and the queue's own screen shows: the Setlist screen, now empty.
test('Delete of the only song ends play mode', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  await page.evaluate((record) => new Promise((resolve, reject) => {
    const open = indexedDB.open('setlist');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const transaction = open.result.transaction('setlists', 'readwrite');
      transaction.objectStore('setlists').put(record);
      transaction.oncomplete = () => { open.result.close(); resolve(); };
      transaction.onabort = () => reject(transaction.error);
    };
  }), { id: 'one', name: 'One song', songIds: ['sample-ticha-noc'], ...times });

  await play(page, '#/setlist/one', playHash('sample-ticha-noc', 'one'));
  await expectShown(page, ['Tichá noc', '1 / 1', 'End of setlist']);
  await edit(page);
  await deleteSong(page);
  await expect(page.getByRole('heading', { name: 'One song' })).toBeVisible();
  expect(await hash(page)).toBe('#/setlist/one');
  await expect(page.getByText('0 songs')).toBeVisible();
});

// Rule (Edit the current song): in the song list, the deleted only song ends play mode
// at the Songs screen, with the search text.
test('Delete of the only matching song shows the Songs screen', async ({ page }) => {
  await play(page, '', '#/play/songs/sample-ticha-noc?q=gruber');
  await expectShown(page, ['Tichá noc', '1 / 1', 'End of list']);
  await edit(page);
  await deleteSong(page);
  await expect(page.getByRole('heading', { name: 'Songs' })).toBeVisible();
  await expect(page.getByRole('searchbox', { name: 'Search songs' })).toHaveValue('gruber');
  await expect.poll(() => hash(page)).toBe('#/');
});
