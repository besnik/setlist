// Play mode of a setlist (product spec play-mode.md: The play queue, Content, Previous
// and next, Close, Font size and screen lock; UX "Play bar"): opened by its address
// `#/play/setlist/<id>/<song id>`, also after a reload; the position and the next title;
// Previous / Next with their disabled ends, quick taps, the focus and the arrow keys;
// the address replaced on a move; close with ×, Escape and Back, also after a direct
// address; an unknown setlist or song, a damaged record; changes in another tab; the
// font size and the screen lock across moves; the layout on a 320 px phone.
// Starting play mode from the Setlist screen (the Play pill, a row) is tested in
// setlist.spec.js; here the setlist screen opens the play address as a new entry.

import { test, expect } from '@playwright/test';
import { expectNear } from '../pixels.js';

const SAMPLE = 'sample-setlist';
const SAMPLE_TITLES = ['Amazing Grace', 'Greensleeves', 'House of the Rising Sun', 'When the Saints Go Marching In'];
const SAMPLE_IDS = ['sample-amazing-grace', 'sample-greensleeves', 'sample-house-of-the-rising-sun', 'sample-when-the-saints'];
const times = { createdAt: '2026-11-01T09:00:00.000Z', updatedAt: '2026-11-01T09:00:00.000Z' };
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

// Runs one request on a store of the app's database from the page: 'delete' (key) or
// 'put' (a list of records).
function inStore(page, store, operation, argument) {
  return page.evaluate(
    ([name, op, arg]) => new Promise((resolve, reject) => {
      const open = indexedDB.open('setlist');
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const db = open.result;
        const transaction = db.transaction(name, 'readwrite');
        const objects = transaction.objectStore(name);
        const request = op === 'put' ? arg.map((record) => objects.put(record)).at(-1) : objects[op](arg);
        transaction.oncomplete = () => { db.close(); resolve(request.result); };
        transaction.onabort = () => reject(transaction.error);
      };
    }),
    [store, operation, argument],
  );
}

// Opens the app once so the database exists (with the samples), then puts these setlists in.
async function withSetlists(page, setlists) {
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  await inStore(page, 'setlists', 'put', setlists);
}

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
  await expect(page.locator('.song-header .key-chip')).toHaveText('Am▾') // the Transpose button (T-100);
  await expect(page.locator('.song-sheet')).toBeVisible();
  await expect(count(page)).toHaveText('3 / 4');
  await expect(nextLine(page)).toHaveText('Next: When the Saints Go Marching In');
  await expect(page.getByRole('button', { name: 'Add to setlist' })).toHaveCount(0);
  await expect(page.locator('.tab-bar')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Edit song' })).toHaveAttribute('href', '#/song/sample-house-of-the-rising-sun/edit');

  await page.reload();
  await expect(title(page)).toHaveText('House of the Rising Sun');
  await expect(count(page)).toHaveText('3 / 4');
});

// A ChordPro song shows with its own sheet, as in the Song view.
test('a ChordPro song shows its chord sheet', async ({ page }) => {
  await withSetlists(page, [{ id: 'slovak', name: 'Slovak', songIds: ['sample-a-od-presova'], ...times }]);
  await page.goto(`./${playHash('sample-a-od-presova', 'slovak')}`);
  await expect(page.locator('.chordpro-sheet')).toBeVisible();
});

// Rules (Previous and next): Next and Previous move one song, open it at the top and
// replace the address (no history entry); the ends are disabled and a tap there does
// nothing; the last song shows "End of setlist".
test('Next and Previous move through the setlist and stop at its ends', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 400 });
  await playFromSetlist(page);
  const entries = await historyLength(page);

  expect(await shown(page)).toEqual(['Amazing Grace', '1 / 4', 'Next: Greensleeves']);
  await expect(previous(page)).toHaveAttribute('aria-disabled', 'true');
  await previous(page).click({ force: true }); // Playwright waits for an enabled button otherwise
  await expect(title(page)).toHaveText('Amazing Grace');

  await page.evaluate(() => window.scrollTo(0, 200));
  await next(page).click();
  await expect(title(page)).toHaveText('Greensleeves');
  expect(await shown(page)).toEqual(['Greensleeves', '2 / 4', 'Next: House of the Rising Sun']);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  expect(await hash(page)).toBe(playHash('sample-greensleeves'));
  await expect(previous(page)).toHaveAttribute('aria-disabled', 'false');

  await next(page).click();
  await next(page).click();
  await expect(title(page)).toHaveText('When the Saints Go Marching In');
  expect(await shown(page)).toEqual(['When the Saints Go Marching In', '4 / 4', 'End of setlist']);
  await expect(next(page)).toHaveAttribute('aria-disabled', 'true');
  await next(page).click({ force: true });
  await expect(count(page)).toHaveText('4 / 4');
  expect(await hash(page)).toBe(playHash('sample-when-the-saints'));

  await previous(page).click();
  await expect(title(page)).toHaveText('House of the Rising Sun');
  expect(await historyLength(page)).toBe(entries);
});

// Rule (Previous and next): a queue of one song has both buttons disabled, `1 / 1`.
test('a setlist of one song has both buttons disabled', async ({ page }) => {
  await withSetlists(page, [{ id: 'one', name: 'One', songIds: ['sample-greensleeves'], ...times }]);
  await page.goto(`./${playHash('sample-greensleeves', 'one')}`);

  expect(await shown(page)).toEqual(['Greensleeves', '1 / 1', 'End of setlist']);
  await expect(previous(page)).toHaveAttribute('aria-disabled', 'true');
  await expect(next(page)).toHaveAttribute('aria-disabled', 'true');
});

// Rule (Previous and next): quick taps are never lost, and stop at the last song.
test('quick taps on Next are never lost', async ({ page }) => {
  await playFromSetlist(page);
  await next(page).click();
  await next(page).click();
  await next(page).click();
  await expect(count(page)).toHaveText('4 / 4');
  await expect(title(page)).toHaveText('When the Saints Go Marching In');

  // Taps dispatched in one go, before any move has finished.
  await page.goto(`./${playHash(SAMPLE_IDS[0])}`);
  await expect(count(page)).toHaveText('1 / 4');
  await page.evaluate(() => {
    const button = document.querySelector('[data-action="next-song"]');
    for (let tap = 0; tap < 2; tap += 1) button.click();
  });
  await expect(count(page)).toHaveText('3 / 4');
  await page.evaluate(() => {
    const button = document.querySelector('[data-action="next-song"]');
    for (let tap = 0; tap < 5; tap += 1) button.click();
  });
  await expect(count(page)).toHaveText('4 / 4');
  expect(await hash(page)).toBe(playHash('sample-when-the-saints'));
});

// Rules (Previous and next): the arrow keys act as Next and Previous; a key with a
// modifier does nothing; a button that becomes disabled keeps the keyboard focus.
test('the arrow keys move, a modifier does nothing, the focus stays', async ({ page }) => {
  await playFromSetlist(page, SAMPLE_IDS[2]);

  await page.keyboard.press('ArrowRight');
  await expect(title(page)).toHaveText('When the Saints Go Marching In');
  await page.keyboard.press('ArrowLeft');
  await expect(title(page)).toHaveText('House of the Rising Sun');
  for (const key of ['Shift+ArrowRight', 'Control+ArrowRight', 'Meta+ArrowRight']) await page.keyboard.press(key);
  // Alt + Left is the browser's Back: dispatched as an event only, so the browser does not go back.
  await page.evaluate(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', altKey: true, bubbles: true })));
  await expect(count(page)).toHaveText('3 / 4');

  await next(page).focus();
  await page.keyboard.press('Enter');
  await expect(title(page)).toHaveText('When the Saints Go Marching In');
  await expect(next(page)).toHaveAttribute('aria-disabled', 'true');
  await expect(next(page)).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(title(page)).toHaveText('House of the Rising Sun');
  await expect(next(page)).toBeFocused();
});

// Rules (Close): ×, Escape and Back end play mode and return to the Setlist screen it
// was started from — back in the history, however many songs were played.
for (const [name, close] of [
  ['the close button', (page) => closeButton(page).click()],
  ['Escape', (page) => page.keyboard.press('Escape')],
  ['Back', (page) => page.goBack()],
]) {
  test(`${name} returns to the Setlist screen after several moves`, async ({ page }) => {
    await playFromSetlist(page);
    const entries = await historyLength(page);
    await next(page).click();
    await next(page).click();
    await expect(count(page)).toHaveText('3 / 4');

    await close(page);
    await expect(setlistHeading(page)).toBeVisible();
    expect(await hash(page)).toBe(`#/setlist/${SAMPLE}`);
    expect(await historyLength(page)).toBe(entries);
  });
}

// Rule (Close): opened directly by its address, × and Escape show the Setlist screen
// in its place; the app does not leave to the previous website.
for (const [name, close] of [
  ['the close button', (page) => closeButton(page).click()],
  ['Escape', (page) => page.keyboard.press('Escape')],
]) {
  test(`${name} after a direct address shows the Setlist screen`, async ({ page }) => {
    await page.goto(`./${playHash(SAMPLE_IDS[1])}`);
    await expect(title(page)).toHaveText('Greensleeves');
    const entries = await historyLength(page);

    await close(page);
    await expect(setlistHeading(page)).toBeVisible();
    expect(await hash(page)).toBe(`#/setlist/${SAMPLE}`);
    expect(await historyLength(page)).toBe(entries);
  });
}

// Rules (The play queue): an unknown setlist shows the Setlists screen; a song not in
// the queue (not in the setlist, or unknown) shows the Setlist screen.
test('an unknown setlist or a song not in it shows the right screen', async ({ page }) => {
  await page.goto(`./${playHash(SAMPLE_IDS[0], 'no-such-setlist')}`);
  await expect(page.getByRole('heading', { name: 'Setlists' })).toBeVisible();
  expect(await hash(page)).toBe('#/setlists');

  for (const songId of ['sample-ticha-noc', 'no-such-song']) {
    // From the second song on, only the hash changes and the Setlist screen is still
    // shown from the round before: wait for the address to be replaced first.
    await page.goto(`./${playHash(songId)}`);
    await expect.poll(() => hash(page)).toBe(`#/setlist/${SAMPLE}`);
    await expect(setlistHeading(page)).toBeVisible();
  }
});

// Rule (The play queue): a damaged song record is left out of the queue, as on the
// Setlist screen.
test('a damaged song is left out of the queue', async ({ page }) => {
  await withSetlists(page, [{ id: 'mixed', name: 'Mixed', songIds: ['sample-greensleeves', 'damaged', 'sample-ticha-noc'], ...times }]);
  await inStore(page, 'songs', 'put', [{ id: 'damaged', title: 42 }]);
  await page.goto(`./${playHash('sample-greensleeves', 'mixed')}`);

  await expect(count(page)).toHaveText('1 / 2');
  await expect(nextLine(page)).toHaveText('Next: Tichá noc');
  await next(page).click();
  await expect(title(page)).toHaveText('Tichá noc');

  await page.goto(`./${playHash('damaged', 'mixed')}`);
  await expect(page.getByRole('heading', { name: 'Mixed' })).toBeVisible();
});

// Rule (The play queue): a change in another tab leaves the shown song as it is; the
// next move uses the queue as saved then.
test('a change in another tab counts from the next move', async ({ page }) => {
  await playFromSetlist(page, SAMPLE_IDS[1]);
  await expect(count(page)).toHaveText('2 / 4');

  // The next song is removed and another one added at the end.
  await inStore(page, 'setlists', 'put', [{
    id: SAMPLE, name: 'Sample setlist', ...times,
    songIds: ['sample-amazing-grace', 'sample-greensleeves', 'sample-when-the-saints', 'sample-ticha-noc'],
  }]);
  expect(await shown(page)).toEqual(['Greensleeves', '2 / 4', 'Next: House of the Rising Sun']);
  await next(page).click();
  await expect(title(page)).toHaveText('When the Saints Go Marching In');
  expect(await shown(page)).toEqual(['When the Saints Go Marching In', '3 / 4', 'Next: Tichá noc']);
});

// Rule (The play queue): given the shown song was removed or the setlist deleted in
// another tab, the next move shows the queue's own screen.
test('a move after the song or the setlist is gone shows the queue\'s screen', async ({ page }) => {
  await playFromSetlist(page, SAMPLE_IDS[1]);
  await inStore(page, 'songs', 'delete', 'sample-greensleeves');
  await expect(title(page)).toHaveText('Greensleeves');
  await next(page).click();
  await expect(setlistHeading(page)).toBeVisible();
  expect(await hash(page)).toBe(`#/setlist/${SAMPLE}`);

  await page.goto(`./${playHash(SAMPLE_IDS[0])}`);
  await expect(title(page)).toHaveText('Amazing Grace');
  await inStore(page, 'setlists', 'delete', SAMPLE);
  await next(page).click();
  await expect(page.getByRole('heading', { name: 'Setlists' })).toBeVisible();
  expect(await hash(page)).toBe('#/setlists');
});

// Rules (Font size and screen lock): A− and A+ as in the Song view; the size stays
// when moving and is the Song view's size too.
test('the font size stays across moves and is shared with the Song view', async ({ page }) => {
  await page.goto(`./${playHash(SAMPLE_IDS[0])}`);
  const sheetSize = () => page.locator('.song-sheet').evaluate((el) => getComputedStyle(el).fontSize);
  expect(await sheetSize()).toBe('16px');

  await page.getByRole('button', { name: 'Larger text' }).click();
  await page.getByRole('button', { name: 'Larger text' }).click();
  await expect.poll(sheetSize).toBe('20px');
  await next(page).click();
  await expect(title(page)).toHaveText('Greensleeves');
  await expect.poll(sheetSize).toBe('20px');
  await page.getByRole('button', { name: 'Smaller text' }).click();
  await expect.poll(sheetSize).toBe('18px');

  // The play screen has the same heading: wait until the Song view has replaced it, and
  // poll, as the sheet read can catch the element being replaced (empty size).
  await page.goto('./#/song/sample-greensleeves');
  await expect(count(page)).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Greensleeves' })).toBeVisible();
  await expect.poll(sheetSize).toBe('18px');
});

// Rule (Font size and screen lock): the screen stays on while play mode is shown,
// with one lock across moves, released when play mode ends.
test('play mode holds one screen lock across moves', async ({ page }) => {
  await page.addInitScript(() => {
    window.wakeLockLog = { requests: 0, held: 0 };
    const log = window.wakeLockLog;
    Object.defineProperty(navigator, 'wakeLock', {
      configurable: true,
      value: {
        async request() {
          log.requests += 1;
          log.held += 1;
          const lock = { released: false, async release() { if (!lock.released) log.held -= 1; lock.released = true; } };
          return lock;
        },
      },
    });
  });
  const lockLog = () => page.evaluate(() => ({ ...window.wakeLockLog }));
  await playFromSetlist(page);
  await expect.poll(lockLog).toEqual({ requests: 1, held: 1 });

  await next(page).click();
  await next(page).click();
  await expect(count(page)).toHaveText('3 / 4');
  expect(await lockLog()).toEqual({ requests: 1, held: 1 });

  await closeButton(page).click();
  await expect(setlistHeading(page)).toBeVisible();
  await expect.poll(lockLog).toEqual({ requests: 1, held: 0 });
});

// UX (Play bar): on a 320 px phone the bar sits at the bottom of the window, Previous
// 64 × 64 left, Next 96 × 64 right, the long next title shortened in between; the last
// line of a song can scroll above the bar.
test('the play bar fits a 320 px phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto(`./${playHash(SAMPLE_IDS[2])}`);
  await expect(title(page)).toHaveText('House of the Rising Sun');

  const bar = await page.locator('.play-bar').boundingBox();
  expectNear(bar.y + bar.height, 568, 'bottom of the play bar');
  expect(bar.width).toBe(320);
  expectNear(bar.height, 81, 'height of the play bar');
  const prev = await previous(page).boundingBox();
  const nxt = await next(page).boundingBox();
  expect([prev.x, prev.width, prev.height]).toEqual([16, 64, 64]);
  expect([nxt.x + nxt.width, nxt.width, nxt.height]).toEqual([304, 96, 64]);
  const line = nextLine(page);
  expect(await line.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true); // shortened with an ellipsis
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);

  // Scrolled to the end, the source line or the last line of the sheet is above the bar.
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  const last = await page.locator('#play-song > :last-child').boundingBox();
  expect(last.y + last.height).toBeLessThanOrEqual(bar.y);
});
