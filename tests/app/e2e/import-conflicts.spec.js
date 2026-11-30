// The conflict question of Import file… (product spec import-export.md: Conflicts,
// Keep both, Replace mine, Skip, Setlists of the file, Saving fails; design: "Questions
// and messages", guidelines "Dialog with stacked buttons"): the question's texts,
// buttons and focus, cases B and D, setlist conflicts, each choice, Cancel and the
// other ways to close it, a long list, a second import of the same file, changes in
// another tab while the question is open, and a failed save after the question.

import { test, expect } from '@playwright/test';
import { inStore } from '../stored.js';

const moreButton = (page) => page.getByRole('button', { name: 'More' });
const dialogNamed = (page, title) => page.getByRole('dialog', { name: title });
const songsQuestion = (page) => dialogNamed(page, 'Some songs differ from yours');
const itemsQuestion = (page) => dialogNamed(page, 'Some items differ from yours');
const focusedName = (page) => page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent);
const openDialogs = (page) => page.locator('dialog[open]').count();

const TIMES = { createdAt: '2026-09-01T08:00:00.000Z', updatedAt: '2026-09-02T08:00:00.000Z' };
const SAINTS = 'sample-when-the-saints';
const SAINTS_TITLE = 'When the Saints Go Marching In';

/** The text of a Setlist file with these songs and setlists. */
const setlistFile = ({ songs = [], setlists = [] } = {}) =>
  JSON.stringify({ app: 'setlist', fileVersion: 1, exportedAt: '2026-11-30T10:00:00.000Z', songs, setlists });

/** Chooses Import file… in the More menu and gives the file chooser a file. */
async function importFile(page, content) {
  const choosing = page.waitForEvent('filechooser');
  await moreButton(page).click();
  await page.getByRole('menuitem', { name: 'Import file…' }).click();
  await (await choosing).setFiles({ name: 'songs.json', mimeType: 'application/json', buffer: Buffer.from(content) });
}

/** Expects the result message with this title and lines and closes it. */
async function expectResult(page, title, lines) {
  const shown = dialogNamed(page, title);
  await expect(shown.locator('p')).toHaveText(lines);
  await shown.getByRole('button', { name: 'Close' }).click();
  await expect(shown).toBeHidden();
  await expect.poll(() => focusedName(page)).toBe('More');
}

/** The stored songs and setlists, sorted by id. */
async function stored(page) {
  const byId = (a, b) => (a.id < b.id ? -1 : 1);
  return {
    songs: (await inStore(page, 'songs', 'getAll')).sort(byId),
    setlists: (await inStore(page, 'setlists', 'getAll')).sort(byId),
  };
}

const storedSong = async (page, id) => (await inStore(page, 'songs', 'getAll')).find((record) => record.id === id);
const songsTitled = async (page, title) => (await inStore(page, 'songs', 'getAll')).filter((record) => record.title === title);

/** A time within the last minute (a record changed by this import). */
const isNow = (time) => Math.abs(Date.parse(time) - Date.now()) < 60_000;

/** The app on the Songs screen with the sample songs; returns the stored Saints song. */
async function start(page, address = './') {
  await page.goto(address);
  await expect(moreButton(page)).toBeVisible();
  return storedSong(page, SAINTS);
}

// Rules (Conflicts): the question shows before anything is saved — its title, the
// summary line, the list, the four stacked buttons; the title has the focus and the
// dialog opens scrolled to its top. Keep both (case B): the song of the file is added
// with " (2)" and a new id, and the file's setlist points to the added song.
test('the question about a song with the same id, and Keep both', async ({ page }) => {
  const saints = await start(page);
  const before = await stored(page);
  const fileSaints = { ...saints, text: 'Other words', updatedAt: '2026-10-01T08:00:00.000Z' };
  const newSong = { id: 'friend-1', title: 'From a friend', artist: '', key: '', format: 'plain', notation: 'unknown', text: 'la', ...TIMES };
  const grace = await storedSong(page, 'sample-amazing-grace');
  await importFile(page, setlistFile({
    songs: [fileSaints, newSong, grace],
    setlists: [{ id: 'gig', name: 'Friday gig', songIds: [SAINTS, 'friend-1'], ...TIMES }],
  }));

  const question = songsQuestion(page);
  await expect(question).toBeVisible();
  await expect(question.locator('p').first()).toHaveText('In the file: 1 new song and 1 new setlist, 1 song you already have, 1 song that differs.');
  await expect(question.getByText('These differ from your versions:')).toBeVisible();
  await expect(question.locator('li')).toHaveText([`${SAINTS_TITLE} — Traditional`]);
  await expect(question.getByRole('button')).toHaveText(['Keep both', 'Replace mine', 'Skip', 'Cancel']);
  await expect.poll(() => focusedName(page)).toBe('Some songs differ from yours');
  expect(await question.evaluate((element) => element.scrollTop)).toBe(0);
  expect(await stored(page), 'nothing is saved before the choice').toEqual(before);

  await question.getByRole('button', { name: 'Keep both' }).click();
  await expectResult(page, 'Import done', ['Added: 2 songs, 1 setlist.', 'Already on this device: 1 song.']);
  await expect(page.getByText('9 songs')).toBeVisible();
  await expect(page.locator('.song-row', { hasText: `${SAINTS_TITLE} (2)` })).toBeVisible();

  expect(await storedSong(page, SAINTS), 'yours is kept').toEqual(saints);
  const [copy] = await songsTitled(page, `${SAINTS_TITLE} (2)`);
  expect(copy.id).toMatch(/^[0-9a-f-]{36}$/);
  expect(copy).toEqual({ ...fileSaints, id: copy.id, title: `${SAINTS_TITLE} (2)` });
  const gig = (await inStore(page, 'setlists', 'getAll')).find((record) => record.id === 'gig');
  expect(gig.songIds).toEqual([copy.id, 'friend-1']);
});

// Rule (Replace mine): your song (case D: another id, the same name) gets the fields of
// the file, keeps its id and the time it was added, its last edit is now, and it stays
// in your setlists; the file's setlist points to it.
test('Replace mine for a song with the same name', async ({ page }) => {
  const saints = await start(page);
  const [sample] = await inStore(page, 'setlists', 'getAll');
  expect(sample.songIds).toContain(SAINTS);
  const fileSaints = {
    ...saints, id: 'friends-saints', title: 'when the saints go marching in', key: 'G', text: 'Oh when the saints', source: 'a friend', importedAt: '2026-08-30', ...TIMES,
  };
  await importFile(page, setlistFile({
    songs: [fileSaints],
    setlists: [{ id: 'gig', name: 'Friday gig', songIds: ['friends-saints'], ...TIMES }],
  }));
  await songsQuestion(page).getByRole('button', { name: 'Replace mine' }).click();
  await expectResult(page, 'Import done', ['Added: 1 setlist.', 'Replaced: 1 song.']);

  const replaced = await storedSong(page, SAINTS);
  expect(isNow(replaced.updatedAt)).toBe(true);
  expect(replaced).toEqual({ ...fileSaints, id: SAINTS, createdAt: saints.createdAt, updatedAt: replaced.updatedAt });
  expect(await storedSong(page, 'friends-saints')).toBeUndefined();
  expect(await inStore(page, 'songs', 'getAll')).toHaveLength(7);
  const setlists = await inStore(page, 'setlists', 'getAll');
  expect(setlists.find((record) => record.id === sample.id)).toEqual(sample);
  expect(setlists.find((record) => record.id === 'gig').songIds).toEqual([SAINTS]);
  await expect(page.locator('.song-row', { hasText: 'when the saints go marching in' })).toBeVisible();
});

// Rules (Keep both, Skip): case D keeps the file's id with " (2)"; the same file
// imported again finds the same conflict and adds one more copy, " (3)", with a new id;
// Skip on a third import changes nothing.
test('Keep both twice, then Skip, for the same file', async ({ page }) => {
  const saints = await start(page);
  const file = setlistFile({ songs: [{ ...saints, id: 'friends-saints', text: 'Other words', ...TIMES }] });

  await importFile(page, file);
  await songsQuestion(page).getByRole('button', { name: 'Keep both' }).click();
  await expectResult(page, 'Import done', ['Added: 1 song.']);
  expect((await storedSong(page, 'friends-saints')).title).toBe(`${SAINTS_TITLE} (2)`);

  await importFile(page, file);
  await expect(songsQuestion(page).locator('li')).toHaveText([`${SAINTS_TITLE} — Traditional`]);
  await songsQuestion(page).getByRole('button', { name: 'Keep both' }).click();
  await expectResult(page, 'Import done', ['Added: 1 song.']);
  const [third] = await songsTitled(page, `${SAINTS_TITLE} (3)`);
  expect(third.id).toMatch(/^[0-9a-f-]{36}$/);
  await expect(page.getByText('9 songs')).toBeVisible();

  const before = await stored(page);
  await importFile(page, file);
  await songsQuestion(page).getByRole('button', { name: 'Skip' }).click();
  await expectResult(page, 'Nothing to import', ['Skipped: 1 song that differs, yours was kept.']);
  expect(await stored(page)).toEqual(before);
});

// Rules: a setlist with the same id and other content is a conflict ("(setlist)" in
// the list, the title "Some items…"). Replace mine: your setlist gets the file's name
// and songs, keeps its id and the time it was created; Keep both: added with a new id
// and " (2)".
test('a setlist in conflict: Replace mine and Keep both', async ({ page }) => {
  await start(page, './#/setlists');
  const [sample] = await inStore(page, 'setlists', 'getAll');
  const fileSample = { ...sample, name: 'Sunday set', songIds: ['sample-ticha-noc', 'sample-amazing-grace'], ...TIMES };
  const file = setlistFile({ setlists: [fileSample] });

  await importFile(page, file);
  const question = itemsQuestion(page);
  await expect(question.locator('p').first()).toHaveText('In the file: 1 setlist that differs.');
  await expect(question.locator('li')).toHaveText(['Sunday set (setlist)']);
  await question.getByRole('button', { name: 'Replace mine' }).click();
  await expectResult(page, 'Import done', ['Replaced: 1 setlist.']);
  await expect(page.locator('.setlist-row', { hasText: 'Sunday set' })).toBeVisible();
  const replaced = (await inStore(page, 'setlists', 'getAll'))[0];
  expect(isNow(replaced.updatedAt)).toBe(true);
  expect(replaced).toEqual({ ...fileSample, createdAt: sample.createdAt, updatedAt: replaced.updatedAt });

  await importFile(page, setlistFile({ setlists: [{ ...sample, name: 'Old set', ...TIMES }] }));
  await itemsQuestion(page).getByRole('button', { name: 'Keep both' }).click();
  await expectResult(page, 'Import done', ['Added: 1 setlist.']);
  await expect(page.getByText('2 setlists', { exact: true })).toBeVisible();
  const copy = (await inStore(page, 'setlists', 'getAll')).find((record) => record.name === 'Old set (2)');
  expect(copy.id).toMatch(/^[0-9a-f-]{36}$/);
  expect(copy.songIds).toEqual(sample.songIds);
});

// Rule: Cancel, Escape, a tap outside, Back and a close by the browser (Android's back
// gesture) close the question; nothing is saved, the focus is on More.
for (const [way, close] of [
  ['Cancel', (page) => songsQuestion(page).getByRole('button', { name: 'Cancel' }).click()],
  ['Escape', (page) => page.keyboard.press('Escape')],
  ['a tap outside', (page) => page.mouse.click(5, 5)],
  ['the browser', (page) => page.evaluate(() => document.querySelector('dialog[open]').close())],
]) {
  test(`${way} closes the question and saves nothing`, async ({ page }) => {
    const saints = await start(page);
    const before = await stored(page);
    await importFile(page, setlistFile({ songs: [{ ...saints, text: 'Other words' }, { ...saints, id: 'new', title: 'New' }] }));
    await expect(songsQuestion(page)).toBeVisible();
    await close(page);
    await expect(songsQuestion(page)).toBeHidden();
    await expect.poll(() => focusedName(page)).toBe('More');
    await page.waitForTimeout(200); // a result would come now
    expect(await openDialogs(page)).toBe(0);
    expect(await stored(page)).toEqual(before);
  });
}

test('Back closes the question and saves nothing', async ({ page }) => {
  const saints = await start(page);
  await page.goto('./#/setlists');
  await expect(page.getByRole('heading', { name: 'Setlists' })).toBeVisible();
  const before = await stored(page);
  await importFile(page, setlistFile({ songs: [{ ...saints, text: 'Other words' }] }));
  await expect(songsQuestion(page)).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Songs' })).toBeVisible();
  await page.waitForTimeout(200);
  expect(await openDialogs(page)).toBe(0);
  expect(await stored(page)).toEqual(before);
});

// Rule and design: at most 20 lines, then "and 5 more"; on a phone in landscape the
// question scrolls inside the dialog, opens at its top, and every button can be reached.
test('a long list on a small screen', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 360 });
  const saints = await start(page);
  const songs = Array.from({ length: 25 }, (_, index) => ({ ...saints, id: `copy-${index + 1}`, text: `Verse ${index + 1}` }));
  await importFile(page, setlistFile({ songs }));
  const question = songsQuestion(page);
  await expect(question.locator('li')).toHaveCount(21);
  await expect(question.locator('li').last()).toHaveText('and 5 more');
  expect(await question.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(true);
  await expect.poll(() => focusedName(page)).toBe('Some songs differ from yours');
  await page.waitForTimeout(200); // WebKit scrolled to a focused last button only after opening
  expect(await question.evaluate((element) => element.scrollTop)).toBe(0);
  await expect(question.getByRole('heading')).toBeInViewport();
  const box = await question.boundingBox();
  expect(box.height).toBeLessThanOrEqual(360 * 0.85 + 1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(640);

  await question.getByRole('button', { name: 'Keep both' }).click(); // scrolled into view
  await expectResult(page, 'Import done', ['Added: 25 songs.']);
  expect(await songsTitled(page, `${SAINTS_TITLE} (26)`)).toHaveLength(1);
});

// Design: on a 320 px phone a long name ends with an ellipsis, the page never scrolls
// sideways, and every button can be reached.
test('the question on a 320 px phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const saints = await start(page);
  const long = { ...saints, id: 'long', title: `${SAINTS_TITLE} ${'and again '.repeat(15)}`.trim() };
  await inStore(page, 'songs', 'put', [long]);
  await importFile(page, setlistFile({ songs: [{ ...long, text: 'x' }, { ...saints, text: 'Other words' }] }));
  const question = songsQuestion(page);
  await expect(question.locator('li')).toHaveCount(2);
  const line = question.locator('li').first();
  expect(await line.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  const box = await question.boundingBox();
  expect(box.width).toBeLessThanOrEqual(320);
  await question.getByRole('button', { name: 'Skip' }).click();
  await expectResult(page, 'Nothing to import', ['Skipped: 2 songs that differ, yours were kept.']);
});

// Rule (Saving fails): changes made in another tab while the question is open are
// matched again with the choice made, without a new question — here your song was
// deleted, so the song of the file is added as new.
test('a change in another tab while the question is open', async ({ page }) => {
  const saints = await start(page);
  const fileSaints = { ...saints, text: 'Other words' };
  await importFile(page, setlistFile({ songs: [fileSaints] }));
  await expect(songsQuestion(page)).toBeVisible();
  await page.evaluate((id) => new Promise((resolve, reject) => {
    const open = indexedDB.open('setlist');
    open.onsuccess = () => {
      const transaction = open.result.transaction('songs', 'readwrite');
      transaction.objectStore('songs').delete(id);
      transaction.oncomplete = () => { open.result.close(); resolve(); };
      transaction.onabort = () => reject(transaction.error);
    };
  }), SAINTS);
  await songsQuestion(page).getByRole('button', { name: 'Replace mine' }).click();
  await expectResult(page, 'Import done', ['Added: 1 song.']);
  expect(await storedSong(page, SAINTS)).toEqual(fileSaints);
  expect(await openDialogs(page)).toBe(0);
});

// Rule (Saving fails): storage full after the question — nothing is saved, the message shows.
test('full storage after the question saves nothing', async ({ page }) => {
  const saints = await start(page);
  const before = await stored(page);
  await importFile(page, setlistFile({ songs: [{ ...saints, text: 'Other words' }, { ...saints, id: 'new', title: 'New' }] }));
  await expect(songsQuestion(page)).toBeVisible();
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    let writes = 0;
    IDBObjectStore.prototype.put = function full(...args) {
      writes += 1;
      if (writes === 2) throw new DOMException('The device is full', 'QuotaExceededError');
      return put.apply(this, args);
    };
  });
  await songsQuestion(page).getByRole('button', { name: 'Keep both' }).click();
  await expectResult(page, 'Import file', ["Could not import. The device's storage is full or not available. Nothing was changed."]);
  expect(await stored(page)).toEqual(before);
});
