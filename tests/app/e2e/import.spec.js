// Import file (product spec import-export.md: Choosing the file, Is it the same song?,
// Setlists of the file, Result, Saving fails): the file chooser, the cases A, C and E,
// conflicts skipped, the file's setlists and their songs, damaged records of the file
// left out, the result and the screen shown again, and full storage (one transaction,
// all or nothing). The checks of the file, the rules of the plan and the messages are
// unit tests (library-file, import-plan, import-message); the conflict question and its
// choices: import-conflicts.spec.js.

import { test, expect } from '@playwright/test';
import { inStore } from '../stored.js';

const moreButton = (page) => page.getByRole('button', { name: 'More' });
const message = (page, title) => page.getByRole('dialog', { name: title });
const focusedName = (page) => page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent);

const TIMES = { createdAt: '2026-09-01T08:00:00.000Z', updatedAt: '2026-09-02T08:00:00.000Z' };

/** A song record with all fields; `fields` change some of them. */
const song = (fields) => ({
  id: 'song', title: 'Song', artist: 'Artist', key: '', format: 'plain', notation: 'unknown', text: 'la la', ...TIMES, ...fields,
});

/** The text of a Setlist file with these songs and setlists. */
const setlistFile = ({ songs = [], setlists = [] } = {}) =>
  JSON.stringify({ app: 'setlist', jsonVersion: 1, exportedAt: '2026-11-30T10:00:00.000Z', songs, setlists });

/** Chooses Import file in the More menu and gives the file chooser a file. */
async function importFile(page, content) {
  const choosing = page.waitForEvent('filechooser');
  await moreButton(page).click();
  await page.getByRole('menuitem', { name: 'Import file' }).click();
  await (await choosing).setFiles({ name: 'songs.json', mimeType: 'application/json', buffer: Buffer.from(content) });
}

/** Expects the message with this title and lines, closes it, and expects the focus back on More. */
async function expectMessage(page, title, lines) {
  const shown = message(page, title);
  await expect(shown).toBeVisible();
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

/** The stored state of the backup reminder, or null. */
const backupState = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('setlist.backup') ?? 'null'));

/** A stored sample song (the songs of a new install). */
async function storedSong(page, id) {
  return (await inStore(page, 'songs', 'getAll')).find((record) => record.id === id);
}

// Rules: Import file opens the file chooser for one Setlist file. Cases A (same id
// and content), C (another id, same content) and E (new); a conflict (case B) is
// skipped (Skip in the question) and counted; damaged records of the file are left out
// and counted; the result shows, and after Close the Songs screen shows the new songs.
// An added song keeps its id and times from the file. The setlists of the file —
// added, already there (the same name and songs), the same name with other songs added
// with " (2)", a conflict skipped — each point to their songs wherever they ended up,
// songs that exist nowhere left out.
test('new songs are added, the same songs skipped, damaged ones left out', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('11 songs')).toBeVisible();
  const grace = await storedSong(page, 'sample-amazing-grace');

  // Backup reminder (import-export.md): an import that saved nothing is no change; one
  // that saved something is.
  await test.step('an import that saves nothing is no change of the data', async () => {
    await importFile(page, setlistFile({ songs: [grace] }));
    await message(page, 'Nothing to import').getByRole('button', { name: 'Close' }).click();
    expect(await backupState(page)).toBeNull();
  });
  const greensleeves = await storedSong(page, 'sample-greensleeves');
  const saints = await storedSong(page, 'sample-when-the-saints');
  const sample = (await inStore(page, 'setlists', 'getAll')).find((setlist) => setlist.id === 'sample-setlist');
  const added = song({ id: 'friend-1', title: 'From a friend', artist: 'Friend', key: 'G', format: 'chordpro', notation: 'german', text: '[G]la', source: 'a book', importedAt: '2026-08-30' });
  const setlist = (fields) => ({ id: 'set', name: 'Set', songIds: [], ...TIMES, ...fields });

  await test.step('the file chooser takes one Setlist file or song text', async () => {
    const choosing = page.waitForEvent('filechooser');
    await moreButton(page).click();
    await page.getByRole('menuitem', { name: 'Import file' }).click();
    const chooser = await choosing;
    expect(chooser.isMultiple()).toBe(false);
    expect(await chooser.element().getAttribute('accept')).toBe('.json,application/json,.cho,.chordpro,.chopro,.crd,.pro,.txt');
    await chooser.setFiles({
      name: 'songs.json',
      mimeType: 'application/json',
      buffer: Buffer.from(setlistFile({
        songs: [
          { ...grace, createdAt: '2020-01-01T00:00:00.000Z', source: 'other' }, // A: times and source do not count
          { ...greensleeves, id: 'friends-greensleeves', text: `\r\n${greensleeves.text.replace(/\n/g, '\r\n')}  ` }, // C
          { ...saints, text: 'Other words' }, // B: a conflict, skipped
          added, // E
          { ...added, id: 'friend-2' }, // the same content as an earlier song of the file
          { id: 'broken', title: '   ', text: 'x', ...TIMES }, // damaged: empty title
          { ...added, id: 'friend-1', title: 'Twice' }, // damaged: its id came earlier
        ],
        setlists: [
          setlist({ id: 'other-id', name: 'sample SETLIST', songIds: sample.songIds }), // the same name and songs: already
          setlist({ id: 'gig', name: 'Friday gig', songIds: ['friend-1', 'friends-greensleeves', 'nowhere', 'sample-when-the-saints'] }),
          setlist({ id: 'second', name: 'Sample setlist', songIds: ['friend-1'] }), // the same name, other songs: " (2)"
          { ...sample, name: 'Renamed' }, // the same id, other content: a conflict, skipped
          setlist({ id: 'broken', name: '' }), // damaged
        ],
      })),
    });
  });

  await message(page, 'Some items differ from yours').getByRole('button', { name: 'Skip' }).click();
  await expectMessage(page, 'Import done', [
    'Added: 1 song, 2 setlists.',
    'Already on this device: 3 songs, 1 setlist.',
    'Skipped: 1 song, 1 setlist that differ, yours were kept.',
    'Left out: 2 damaged songs, 1 damaged setlist.',
  ]);

  await expect(page.getByText('12 songs')).toBeVisible();
  await expect(page.locator('.song-row', { hasText: 'From a friend' })).toBeVisible();
  const songs = await inStore(page, 'songs', 'getAll');
  expect(songs).toHaveLength(12);
  expect(songs.find((record) => record.id === 'friend-1')).toEqual(added);
  expect(await storedSong(page, 'sample-amazing-grace')).toEqual(grace);
  expect(await storedSong(page, 'sample-when-the-saints')).toEqual(saints);
  expect((await backupState(page)).changedAt).toEqual(expect.any(Number));

  await test.step('the setlists of the file point to their songs', async () => {
    const setlists = await inStore(page, 'setlists', 'getAll');
    expect(setlists).toHaveLength(4);
    expect(setlists.find((record) => record.id === 'gig')).toEqual(
      setlist({ id: 'gig', name: 'Friday gig', songIds: ['friend-1', 'sample-greensleeves', 'sample-when-the-saints'] }),
    );
    expect(setlists.find((record) => record.id === 'second')).toEqual(setlist({ id: 'second', name: 'Sample setlist (2)', songIds: ['friend-1'] }));
    expect(setlists.find((record) => record.id === 'sample-setlist')).toEqual(sample);
  });
});

// Rule: saving fails when storage is full: all of it or nothing — no song or setlist
// of the file is saved.
test('full storage saves nothing of the import', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('11 songs')).toBeVisible();
  const before = await stored(page);
  // The second write of the import fails, as on a full device.
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    let writes = 0;
    IDBObjectStore.prototype.put = function full(...args) {
      writes += 1;
      if (writes === 2) throw new DOMException('The device is full', 'QuotaExceededError');
      return put.apply(this, args);
    };
  });
  await importFile(page, setlistFile({
    songs: [song({ id: 'one', title: 'One' }), song({ id: 'two', title: 'Two' })],
    setlists: [{ id: 'set', name: 'Set', songIds: ['one', 'two'], ...TIMES }],
  }));
  await expectMessage(page, 'Import file', ["Could not import. The device's storage is full or not available. Nothing was changed."]);
  expect(await stored(page)).toEqual(before);
  await expect(page.getByText('11 songs')).toBeVisible();
});
