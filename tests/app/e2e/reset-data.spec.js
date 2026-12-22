// Reset data (product spec settings.md, "Reset data"; UX "Settings screen" and "Reset
// question and failure message"): the Data section's text and Reset data…; the question
// (Cancel focused, Reset as danger) changes nothing when cancelled; Reset deletes every
// song and setlist — damaged records too — and saves the samples as on the first start
// (at the fixed old time), forgets play mode's places, deletion marks, the sync base, the guest setlist and the live rooms of this device, keeps the font size and shows the Songs screen with an
// empty search at the top. When storage is full or refused nothing changes and a
// message shows. The data layer (resetLibrary) is also reached from the page, as in
// storage.spec.js.

import { test, expect } from '@playwright/test';
import { inStore } from '../stored.js';

// Relative to the app's address (Playwright's baseURL), resolved in the page.
const LIBRARY = 'src/data/library-repository.js';
const SAMPLE_SONG_IDS = [
  'sample-amazing-grace', 'sample-greensleeves', 'sample-house-of-the-rising-sun', 'sample-when-the-saints',
];
const TIMES = { createdAt: '2026-01-01T10:00:00.000Z', updatedAt: '2026-01-01T10:00:00.000Z' };
const MY_SONG = { id: 'my-song', title: 'My Song', artist: 'Me', key: 'Am', format: 'chordpro', notation: 'german', text: '[Am]la la', ...TIMES };
const MY_SETLIST = { id: 'my-setlist', name: 'My gig', songIds: ['my-song'], ...TIMES };
const DAMAGED_SONG = { id: 'damaged-song', title: 12, text: 'secret words' };
const DAMAGED_SETLIST = { id: 'damaged-setlist', name: 7 };

const heading = (page) => page.getByRole('heading', { name: 'Settings', level: 1 });
const songsHeading = (page) => page.getByRole('heading', { name: 'Songs', exact: true });
const resetButton = (page) => page.getByRole('button', { name: 'Reset data…' });
const question = (page) => page.getByRole('dialog', { name: 'Reset data?' });
const search = (page) => page.getByRole('searchbox', { name: 'Search songs' });
const sortedIds = (records) => records.map((record) => record.id).sort();
const stored = async (page) => ({ songs: await inStore(page, 'songs', 'getAll'), setlists: await inStore(page, 'setlists', 'getAll') });
const storedResume = (page) => page.evaluate(() => localStorage.getItem('setlist.resume'));

// Stores the user's own song and setlist and a damaged record of each, past the app.
async function storeMyData(page) {
  await inStore(page, 'songs', 'put', [MY_SONG, DAMAGED_SONG]);
  await inStore(page, 'setlists', 'put', [MY_SETLIST, DAMAGED_SETLIST]);
}

// Opens Settings from the More menu of the Songs screen.
async function openSettings(page) {
  await page.getByRole('button', { name: 'More' }).click();
  await page.getByRole('menuitem', { name: 'Settings' }).click();
  await expect(heading(page)).toBeVisible();
}

// Every write of the next transaction after the first fails, as on a full device.
function fillStorage(page) {
  return page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    let writes = 0;
    IDBObjectStore.prototype.put = function full(...args) {
      writes += 1;
      if (writes >= 2) throw new DOMException('The device is full', 'QuotaExceededError');
      return put.apply(this, args);
    };
  });
}

// Rules (Reset data): Reset deletes every song and setlist (damaged ones too) and saves
// the samples as on the first start (the same ids, added and changed now); play mode's
// places are forgotten, so no Continue; the font size, the columns, Show videos in
// play mode and the chord notation stay; the Songs screen shows with an empty search, scrolled to the top, in
// place of Settings (one entry back).
test('Reset brings back the sample data and keeps the font size', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 500 });
  await page.goto('./#/settings');
  await test.step('the Data section shows the text and Reset data…', async () => {
    await expect(page.locator('#settings-data')).toContainText('Delete all songs and setlists on this device and start again with the sample songs.');
    await expect(resetButton(page)).toHaveClass(/pill-button--danger-outline/);
  });
  await page.goto('./');
  await expect(page.getByText('11 songs')).toBeVisible();
  const first = await stored(page);
  await storeMyData(page);
  // A deletion mark and what was remembered at a sync (sync.md, M104).
  await inStore(page, 'deleted', 'put', [{ kind: 'song', id: 'gone', deletedAt: TIMES.updatedAt }]);
  await inStore(page, 'syncBase', 'put', [{ kind: 'song', id: 'my-song', updatedAt: TIMES.updatedAt }]);
  // A guest setlist of a live room (live-room.md, Guest setlist).
  await inStore(page, 'guest', 'put', [{ id: 'guest', roomName: 'Barn', receivedAt: TIMES.updatedAt, setlist: MY_SETLIST, songs: [MY_SONG] }]);
  // A room this device leads (live-room.md, Start a room).
  await inStore(page, 'rooms', 'put', [{ pin: '4821', name: 'Barn', endsAt: TIMES.updatedAt, leaderToken: 'test-token', setlist: MY_SETLIST, songs: [MY_SONG] }]);
  // A room this device is in as a member (live-room.md, Join a room); its server is not here.
  await page.evaluate(() => localStorage.setItem('setlist.memberRoom', JSON.stringify({ pin: '5000', name: 'Barn', memberId: 'm1', secret: 'test-secret', joinedAt: new Date().toISOString() })));
  await page.evaluate(() => localStorage.setItem('setlist.fontSize', '24'));
  await page.evaluate(() => localStorage.setItem('setlist.columns', 'columns'));
  await page.evaluate(() => localStorage.setItem('setlist.playVideo', 'true'));
  await page.evaluate(() => localStorage.setItem('setlist.chordNotation', 'german'));
  await page.evaluate(() => localStorage.setItem('setlist.backup', JSON.stringify({ lastBackupAt: Date.now() - 50 * 864e5, changedAt: Date.now() - 40 * 864e5, snoozedAt: null })));

  // Play the sample setlist and leave it on its second song: Continue shows.
  await page.goto(`./#/play/setlist/sample-setlist/${SAMPLE_SONG_IDS[1]}`);
  await expect(page.locator('.song-header h1')).toHaveText('Greensleeves');
  await page.goto('./#/setlist/sample-setlist');
  await expect(page.locator('.setlist-bar__play')).toHaveText('Continue');

  await page.goto('./');
  await expect(page.getByText('12 songs')).toBeVisible();
  await search(page).fill('a');
  await page.evaluate(() => window.scrollTo(0, 100));
  const index = await page.evaluate(() => history.state.index);
  await openSettings(page);
  await resetButton(page).click();
  await test.step('the question has its texts and buttons, Cancel is focused', async () => {
    await expect(question(page)).toContainText('All songs and setlists on this device will be deleted, and the sample songs and the sample setlist come back, as on the first start. There is no undo.');
    await expect(question(page)).toContainText('To keep a copy, choose Back up everything in the ⋯ menu of the Songs screen first.');
    await expect(question(page)).toContainText('The setlist “My gig” from a live room will be deleted too, and this device leaves the room. It is not in the backup.');
    await expect(question(page).getByRole('button')).toHaveText(['Cancel', 'Reset']);
    await expect(question(page).getByRole('button', { name: 'Reset' })).toHaveClass(/pill-button--danger\b/);
    await expect(question(page).getByRole('button', { name: 'Cancel' })).toBeFocused();
  });
  await question(page).getByRole('button', { name: 'Reset' }).click();

  await expect(songsHeading(page)).toBeVisible();
  await expect(page.getByText('11 songs')).toBeVisible();
  expect(await page.evaluate(() => location.hash)).toBe('');
  expect(await page.evaluate(() => history.state.index)).toBe(index);
  await expect(search(page)).toHaveValue('');
  expect(await page.evaluate(() => window.scrollY)).toBe(0);

  const after = await stored(page);
  expect(sortedIds(after.songs)).toEqual(sortedIds(first.songs));
  expect(sortedIds(after.setlists)).toEqual(['sample-campfire-evening', 'sample-setlist']);
  const withoutTimes = ({ createdAt, updatedAt, ...rest }) => rest;
  expect(after.songs.map(withoutTimes)).toEqual(first.songs.map(withoutTimes));
  expect(after.setlists.map(withoutTimes)).toEqual(first.setlists.map(withoutTimes));
  for (const record of [...after.songs, ...after.setlists]) {
    expect(record.createdAt).toBe('2000-01-01T00:00:00.000Z');
    expect(record.updatedAt).toBe(record.createdAt);
  }
  // Rule (sync.md, Reset data and samples): no deletion marks are written; the stored
  // ones and the sync base are forgotten.
  expect(await inStore(page, 'deleted', 'getAll')).toEqual([]);
  expect(await inStore(page, 'syncBase', 'getAll')).toEqual([]);
  expect(await inStore(page, 'guest', 'getAll')).toEqual([]);
  expect(await inStore(page, 'rooms', 'getAll')).toEqual([]);
  expect(await page.evaluate(() => localStorage.getItem('setlist.memberRoom'))).toBeNull();
  expect(await storedResume(page)).toBeNull();
  expect(await page.evaluate(() => localStorage.getItem('setlist.backup'))).toBeNull();
  await expect(page.getByRole('region', { name: 'Backup reminder' })).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('setlist.fontSize'))).toBe('24');
  expect(await page.evaluate(() => localStorage.getItem('setlist.columns'))).toBe('columns');
  expect(await page.evaluate(() => localStorage.getItem('setlist.playVideo'))).toBe('true');
  expect(await page.evaluate(() => localStorage.getItem('setlist.chordNotation'))).toBe('german');

  // The Setlists screen shows the two sample setlists only; it has no Continue.
  await page.getByRole('link', { name: 'Setlists' }).click();
  await expect(page.locator('.setlist-row')).toHaveCount(2);
  await page.locator('.setlist-row', { hasText: 'Sample setlist' }).click();
  await expect(page.locator('.setlist-bar__play')).toHaveText('Play');

  // The font size is the one chosen before.
  await page.goto(`./#/song/${SAMPLE_SONG_IDS[0]}`);
  await expect(page.locator('.song-sheet')).toHaveCSS('font-size', '24px');

  // An address of a deleted song shows the Songs screen, as after any delete.
  await page.goto('./#/song/my-song');
  await expect(songsHeading(page)).toBeVisible();
});

// resetLibrary (data/library-repository.js): clears both stores — damaged records too —
// and writes the samples in one transaction; refused or full storage rejects with the
// failure's name and changes nothing.
test('resetLibrary clears damaged records and is all or nothing', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('11 songs')).toBeVisible();
  const first = await stored(page);
  await storeMyData(page);
  const reset = () => page.evaluate(async (url) => (await import(new URL(url, document.baseURI).href)).resetLibrary().then(() => 'reset', (error) => error.name), LIBRARY);

  await fillStorage(page);
  const before = await stored(page);
  expect(await reset()).toBe('QuotaExceededError');
  expect(await stored(page)).toEqual(before);

  await page.reload();
  await expect(page.getByText('12 songs')).toBeVisible();
  expect(await reset()).toBe('reset');
  const after = await stored(page);
  expect(sortedIds(after.songs)).toEqual(sortedIds(first.songs));
  expect(sortedIds(after.setlists)).toEqual(['sample-campfire-evening', 'sample-setlist']);

  await test.step('it rejects when storage is not allowed', async () => {
    await page.addInitScript(() => {
      IDBFactory.prototype.open = () => { throw new DOMException('Storage is not allowed', 'SecurityError'); };
    });
    await page.reload();
    await expect(page.getByText('11 songs')).toBeVisible(); // the samples show from memory
    expect(await reset()).toBe('StorageUnavailableError');
  });
});
