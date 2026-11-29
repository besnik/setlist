// Play mode of the song list (product spec play-mode.md: Start, The play queue, Content,
// Close; songs.md, Song list): the Play button on the Songs screen plays the list as
// shown — all songs, or the songs matching the search text, in the list's order — and
// follows the typing; no Play button while the shown list is empty; the address
// `#/play/songs/<song id>` with `?q=` for a filtered list, also after a reload; "End of
// list"; closing with ×, Back and Escape back to the Songs screen with its search text
// and scroll position, also after a reload or a direct address; a song not in the queue.
// The play screen's own rules (moves, keys, swipe, font size) are tested with a
// setlist in play-setlist.spec.js and play-swipe.spec.js.

import { test, expect } from '@playwright/test';

const TITLES = ['A od Prešova', 'Amazing Grace', 'Greensleeves', 'House of the Rising Sun',
  'Tancuj, tancuj, vykrúcaj', 'Tichá noc', 'When the Saints Go Marching In'];

const hash = (page) => page.evaluate(() => location.hash);
const historyLength = (page) => page.evaluate(() => history.length);
const title = (page) => page.locator('.song-header h1');
const count = (page) => page.locator('.play-bar__count');
const nextLine = (page) => page.locator('.play-bar__next');
const next = (page) => page.getByRole('button', { name: 'Next song' });
const playButton = (page) => page.getByRole('link', { name: 'Play songs' });
const search = (page) => page.getByRole('searchbox', { name: 'Search songs' });
const songsHeading = (page) => page.getByRole('heading', { name: 'Songs' });
const rowTitles = (page) => page.locator('.song-row__title').allTextContents();

// The song shown, as [title, position, next line].
const shown = async (page) => [await title(page).textContent(), await count(page).textContent(), await nextLine(page).textContent()];
// Waits until play mode shows this song, as [title, position, next line].
const expectShown = (page, expected) => expect.poll(() => shown(page)).toEqual(expected);
// The Songs screen's address: the start address, or #/ when the app put it in place.
const songsAddress = (page) => expect.poll(() => hash(page)).toMatch(/^(#\/)?$/);

// Opens the Songs screen with the seven sample songs.
async function openSongs(page) {
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
}

// Rules (Start, Content): the Play button starts play mode at the first song of all
// songs, in the list's order, as a new history entry; the last song shows "End of list".
test('the Play button plays all songs from the first', async ({ page }) => {
  await openSongs(page);
  const length = await historyLength(page);

  await playButton(page).click();
  await expectShown(page, ['A od Prešova', '1 / 7', 'Next: Amazing Grace']);
  expect(await hash(page)).toBe('#/play/songs/sample-a-od-presova');
  expect(await historyLength(page)).toBe(length + 1);
  await expect(page.locator('.tab-bar')).toHaveCount(0);

  for (const [index, songTitle] of TITLES.entries()) {
    await expect(title(page)).toHaveText(songTitle);
    await expect(count(page)).toHaveText(`${index + 1} / 7`);
    if (index < TITLES.length - 1) await next(page).click();
  }
  await expectShown(page, ['When the Saints Go Marching In', '7 / 7', 'End of list']);
  await expect(next(page)).toHaveAttribute('aria-disabled', 'true');
  expect(await hash(page)).toBe('#/play/songs/sample-when-the-saints');
  expect(await historyLength(page)).toBe(length + 1); // moves replace the entry
});

// Rules (Start, The play queue): with a search text the Play button plays only the
// matching songs, in the list's order, and the address carries the text; Next skips the
// songs that do not match; a reload keeps the place in the same queue.
test('with a search text the Play button plays the matching songs, also after a reload', async ({ page }) => {
  await openSongs(page);
  await search(page).fill('tr'); // every song but Tichá noc
  await expect(page.locator('.song-row')).toHaveCount(6);

  await playButton(page).click();
  await expectShown(page, ['A od Prešova', '1 / 6', 'Next: Amazing Grace']);
  expect(await hash(page)).toBe('#/play/songs/sample-a-od-presova?q=tr');

  await page.goto('./#/play/songs/sample-tancuj-tancuj-vykrucaj?q=tr');
  await expectShown(page, ['Tancuj, tancuj, vykrúcaj', '5 / 6', 'Next: When the Saints Go Marching In']);
  await next(page).click();
  await expectShown(page, ['When the Saints Go Marching In', '6 / 6', 'End of list']);
  expect(await hash(page)).toBe('#/play/songs/sample-when-the-saints?q=tr');

  await page.reload();
  await expectShown(page, ['When the Saints Go Marching In', '6 / 6', 'End of list']);
});

// Rule (Start): the Play button follows the list as typed and is missing while the shown
// list is empty: a search with no match, or no songs at all.
test('no Play button while the shown list is empty', async ({ page }) => {
  await openSongs(page);
  await search(page).fill('zzz');
  await expect(page.getByText('No songs found.')).toBeVisible();
  await expect(playButton(page)).toHaveCount(0);
  await expect(search(page)).toBeFocused(); // typing keeps the focus in the field

  await search(page).fill('grace');
  await expect(playButton(page)).toHaveAttribute('href', '#/play/songs/sample-amazing-grace?q=grace');
  await search(page).fill('   ');
  await expect(playButton(page)).toHaveAttribute('href', '#/play/songs/sample-a-od-presova');

  await page.evaluate(() => new Promise((resolve, reject) => {
    const open = indexedDB.open('setlist');
    open.onsuccess = () => {
      const transaction = open.result.transaction('songs', 'readwrite');
      transaction.objectStore('songs').clear();
      transaction.oncomplete = () => { open.result.close(); resolve(); };
      transaction.onabort = () => reject(transaction.error);
    };
  }));
  await page.reload();
  await expect(page.getByText('No songs yet. Tap + to add one.')).toBeVisible();
  await expect(playButton(page)).toHaveCount(0);
});

// Rule (Close): ×, Back and Escape end play mode and return to the Songs screen with its
// search text, without adding to the history (the scroll position: the next test).
for (const [name, close] of [
  ['the close button', (page) => page.getByRole('button', { name: 'Close' }).click()],
  ['Back', (page) => page.goBack()],
  ['Escape', (page) => page.keyboard.press('Escape')],
]) {
  test(`closing play mode with ${name} returns to the Songs screen as it was`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 300 });
    await openSongs(page);
    await search(page).fill('tr');
    await expect(page.locator('.song-row')).toHaveCount(6);
    await playButton(page).click();
    await next(page).click();
    await expect(title(page)).toHaveText('Amazing Grace');
    const length = await historyLength(page);
    await close(page);

    await expect(songsHeading(page)).toBeVisible();
    await songsAddress(page);
    await expect(search(page)).toHaveValue('tr');
    expect(await rowTitles(page)).toEqual(TITLES.filter((songTitle) => songTitle !== 'Tichá noc'));
    expect(await historyLength(page)).toBe(length); // play mode's entry, now ahead
  });
}

// Rule (Close): the Songs screen returns to where it was scrolled.
test('closing play mode keeps the scroll position of the Songs screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 300 });
  await openSongs(page);
  await search(page).fill('tr');
  await page.evaluate(() => window.scrollTo(0, 150));
  const scrolled = await page.evaluate(() => window.scrollY);
  expect(scrolled).toBeGreaterThan(0);
  await playButton(page).evaluate((link) => link.click()); // the header is scrolled away
  await expect(title(page)).toHaveText('A od Prešova');
  await page.keyboard.press('Escape');
  await expect(songsHeading(page)).toBeAttached();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(scrolled);
});

// Rule (Close): a blank search text (spaces only) matches every song, and closing play
// mode returns the Songs screen as it was, with that text still in the field.
test('closing play mode keeps a blank search text of the Songs screen', async ({ page }) => {
  await openSongs(page);
  await search(page).fill('   ');
  await playButton(page).click();
  await expect(title(page)).toHaveText('A od Prešova');
  await page.keyboard.press('Escape');
  await expect(songsHeading(page)).toBeVisible();
  await expect(search(page)).toHaveValue('   ');
});

// Rule (Close): after a reload of a filtered address, Back and × show the Songs screen
// with that text as its search text; opened directly, × and Escape show the Songs screen
// in place of play mode (the app does not leave to the previous website).
test('after a reload Back shows the Songs screen with the search text', async ({ page }) => {
  await openSongs(page);
  await search(page).fill('Rising');
  await playButton(page).click();
  await expect(title(page)).toHaveText('House of the Rising Sun');
  await page.reload();
  await expect(count(page)).toHaveText('1 / 1');
  await page.goBack();
  await expect(songsHeading(page)).toBeVisible();
  await expect(search(page)).toHaveValue('Rising');
  expect(await rowTitles(page)).toEqual(['House of the Rising Sun']);
});

for (const [name, close] of [
  ['the close button', (page) => page.getByRole('button', { name: 'Close' }).click()],
  ['Escape', (page) => page.keyboard.press('Escape')],
]) {
  test(`${name} after a direct filtered address shows the Songs screen with the search text`, async ({ page }) => {
    await page.goto('./#/play/songs/sample-greensleeves?q=%20Green');
    await expectShown(page, ['Greensleeves', '1 / 1', 'End of list']);
    const length = await historyLength(page);
    await close(page);
    await expect(songsHeading(page)).toBeVisible();
    expect(await hash(page)).toBe('#/');
    await expect(search(page)).toHaveValue(' Green');
    expect(await rowTitles(page)).toEqual(['Greensleeves']);
    expect(await historyLength(page)).toBe(length);
  });
}

// Rule (The play queue): a song not in the queue — not matching the search, or unknown —
// shows the Songs screen (with the search text of the address).
test('a song not in the queue shows the Songs screen', async ({ page }) => {
  await page.goto('./#/play/songs/sample-ticha-noc?q=tr');
  await expect(songsHeading(page)).toBeVisible();
  expect(await hash(page)).toBe('#/');
  await expect(search(page)).toHaveValue('tr');
  await expect(page.locator('.song-row')).toHaveCount(6);

  await page.goto('./#/play/songs/no-such-song');
  await expect(songsHeading(page)).toBeVisible();
  expect(await hash(page)).toBe('#/');
});

// Layout (UX, Songs screen): Play (plain) left of Add (accent), both 44 px, 8 px apart,
// centered on the header, on a 320 px phone.
test('the Play and Add buttons fit the page header of a 320 px phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await openSongs(page);
  const play = await playButton(page).boundingBox();
  const add = await page.getByRole('link', { name: 'Add song' }).boundingBox();
  const header = await page.locator('.page-header').boundingBox();
  expect([play.width, play.height, add.width, add.height]).toEqual([44, 44, 44, 44]);
  expect(add.x - (play.x + play.width)).toBe(8);
  expect(add.x + add.width).toBeLessThanOrEqual(320 - 16);
  expect(Math.abs(play.y + play.height / 2 - (header.y + header.height / 2))).toBeLessThanOrEqual(1);
  const colors = await playButton(page).evaluate((link) => [getComputedStyle(link).backgroundColor, getComputedStyle(link).color]);
  const addBackground = await page.getByRole('link', { name: 'Add song' }).evaluate((link) => getComputedStyle(link).backgroundColor);
  expect(colors[0]).not.toBe(addBackground);
});
