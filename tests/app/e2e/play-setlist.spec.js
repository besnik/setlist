// Play mode of a setlist (product spec play-mode.md: The play queue, Content, Previous
// and next, Close; UX "Play bar"): opened by its address `#/play/setlist/<id>/<song id>`,
// also after a reload; the position and the next title; Previous / Next with their
// disabled ends, the keys and the focus; the address replaced on a move; × after
// several moves back to the Setlist screen.
// Starting play mode from the Setlist screen (the Play pill, a row) is tested in
// setlist.spec.js; here the setlist screen opens the play address as a new entry.
// Unit-tested elsewhere: the disabled buttons of a queue of one song (play-bar.test.js),
// a damaged song left out of the queue (setlists.test.js), where × and a missing record
// lead (routes.test.js). The screen lock across moves is in wake-lock.spec.js, the
// 320 px check in layout.spec.js.

import { test, expect } from '@playwright/test';

const SAMPLE = 'sample-setlist';
const SAMPLE_IDS = ['sample-amazing-grace', 'sample-greensleeves', 'sample-house-of-the-rising-sun', 'sample-when-the-saints', 'sample-a-od-presova'];
const playHash = (songId, id = SAMPLE) => `#/play/setlist/${encodeURIComponent(id)}/${encodeURIComponent(songId)}`;

const hash = (page) => page.evaluate(() => location.hash);
const historyLength = (page) => page.evaluate(() => history.length);
const title = (page) => page.locator('.song-header h1');
const next = (page) => page.getByRole('button', { name: 'Next song' });
const previous = (page) => page.getByRole('button', { name: 'Previous song' });
const count = (page) => page.locator('.play-bar__count');
const nextLine = (page) => page.locator('.play-bar__next');
const closeButton = (page) => page.getByRole('button', { name: 'Close' });
const setlistHeading = (page) => page.getByRole('heading', { name: 'Sample setlist' });

// Opens the sample setlist's screen, then play mode at this song as a new history
// entry (as the Play pill and a row do).
async function playFromSetlist(page, songId = SAMPLE_IDS[0]) {
  await page.goto(`./#/setlist/${SAMPLE}`);
  await expect(setlistHeading(page)).toBeVisible();
  await page.evaluate((target) => { location.hash = target; }, playHash(songId));
  await expect(next(page)).toBeVisible();
}

// The song shown, as [title, position, next line].
const shown = async (page) => [await title(page).textContent(), await count(page).textContent(), await nextLine(page).textContent()];

// Rules (The play queue, Content): the address shows that song at its place in the
// setlist, as the Song view shows it, with the position and the next title; no Add to
// setlist button and no tab bar; a reload keeps it.
test('a play address shows that song at its place, also after a reload', async ({ page }) => {
  await page.goto(`./${playHash('sample-house-of-the-rising-sun')}`);

  await expect(title(page)).toHaveText('House of the Rising Sun');
  await expect(page.locator('.song-header__artist')).toHaveText('Traditional');
  await expect(page.locator('.song-header .key-chip')).toHaveText('Am'); // the Transpose button (T-100)
  await expect(page.locator('.song-sheet')).toBeVisible();
  await expect(count(page)).toHaveText('3 / 5');
  await expect(nextLine(page)).toHaveText('Next: When the Saints Go Marching In');
  await expect(page.getByRole('button', { name: 'Add to setlist' })).toHaveCount(0);
  await expect(page.locator('.tab-bar')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Edit song' })).toHaveAttribute('href', '#/song/sample-house-of-the-rising-sun/edit');

  await page.reload();
  await expect(title(page)).toHaveText('House of the Rising Sun');
  await expect(count(page)).toHaveText('3 / 5');
});

// Rules (Previous and next, Close): Next and Previous move one song, open it at the top
// and replace the address (no history entry); the ends are disabled and a tap there does
// nothing; the last song shows "End of setlist". The keys act as the buttons, and
// a button that becomes disabled keeps the keyboard focus. × after several moves goes
// back to the Setlist screen it was started from.
test('Next and Previous move through the setlist and stop at its ends', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 400 }); // short, so the song scrolls
  await playFromSetlist(page);
  const entries = await historyLength(page);

  expect(await shown(page)).toEqual(['Amazing Grace', '1 / 5', 'Next: Greensleeves']);
  await expect(previous(page)).toHaveAttribute('aria-disabled', 'true');
  await previous(page).click({ force: true }); // Playwright waits for an enabled button otherwise
  await expect(title(page)).toHaveText('Amazing Grace');

  await page.evaluate(() => window.scrollTo(0, 200));
  await next(page).click();
  await expect(title(page)).toHaveText('Greensleeves');
  expect(await shown(page)).toEqual(['Greensleeves', '2 / 5', 'Next: House of the Rising Sun']);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  expect(await hash(page)).toBe(playHash('sample-greensleeves'));
  await expect(previous(page)).toHaveAttribute('aria-disabled', 'false');

  await next(page).click();
  await next(page).click();
  await next(page).click();
  await expect(title(page)).toHaveText('A od Prešova');
  expect(await shown(page)).toEqual(['A od Prešova', '5 / 5', 'End of setlist']);
  await expect(next(page)).toHaveAttribute('aria-disabled', 'true');
  await next(page).click({ force: true });
  await expect(count(page)).toHaveText('5 / 5');
  expect(await hash(page)).toBe(playHash('sample-a-od-presova'));

  await previous(page).click();
  await expect(title(page)).toHaveText('When the Saints Go Marching In');
  expect(await historyLength(page)).toBe(entries);

  await test.step('the keys move, a disabled button keeps the focus', async () => {
    await page.keyboard.press('ArrowRight');
    await expect(title(page)).toHaveText('A od Prešova');
    await page.keyboard.press('ArrowLeft');
    await expect(title(page)).toHaveText('When the Saints Go Marching In');

    await page.keyboard.press('PageDown');
    await expect(title(page)).toHaveText('A od Prešova');
    await previous(page).click(); // the button has the focus from a click: Enter does not press it
    await expect(title(page)).toHaveText('When the Saints Go Marching In');
    await page.keyboard.press('Enter');
    await expect(title(page)).toHaveText('When the Saints Go Marching In');

    await page.keyboard.press('Tab'); // now Enter presses; focus() because Tab skips buttons in some browsers
    await next(page).focus();
    await page.keyboard.press('Enter');
    await expect(title(page)).toHaveText('A od Prešova');
    await expect(next(page)).toHaveAttribute('aria-disabled', 'true');
    await expect(next(page)).toBeFocused();
  });

  await test.step('× after several moves returns to the Setlist screen', async () => {
    await closeButton(page).click();
    await expect(setlistHeading(page)).toBeVisible();
    expect(await hash(page)).toBe(`#/setlist/${SAMPLE}`);
    expect(await historyLength(page)).toBe(entries);
  });
});
