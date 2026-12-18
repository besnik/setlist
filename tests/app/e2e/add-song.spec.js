// Add a song (product spec songs.md, "Manage songs (M005)": Add, Song form, Help next
// to a field, Save fails; UX "Song form screen"): the Add button opens the empty form,
// Save keeps the song after a reload and puts its Song view in the form's place in the
// history, a failed save keeps everything typed, and the help opens and closes. Field
// checks are unit tests (song-fields.test.js); attack strings are in attack-strings.spec.js.

import { test, expect } from '@playwright/test';
import { inStore } from '../stored.js';

const addButton = (page) => page.getByRole('link', { name: 'Add song' });
const save = (page) => page.getByRole('button', { name: 'Save' });
const field = (page, label) => page.getByLabel(label, { exact: true });
const songsHeading = (page) => page.getByRole('heading', { name: 'Songs' });
const hash = (page) => page.evaluate(() => location.hash);
const storedSongs = (page) => inStore(page, 'songs', 'getAll');
const backupState = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('setlist.backup') ?? 'null'));

// Opens the add form from the Songs screen.
async function openForm(page) {
  await page.goto('./');
  await expect(page.getByText('11 songs')).toBeVisible();
  await addButton(page).click();
  await expect(page.getByRole('heading', { name: 'New song' })).toBeVisible();
}

// Rules (Add, Song form, Saved on the device): + opens the empty form at #/new
// (`plain`, `german`); Save cleans the one-line fields, keeps the text exactly as
// typed (empty lines at the start and the end too) and opens the new song's Song
// view; after a reload the song is still there; the form is not left in the history, so
// × in the Song view goes to the Songs screen. The save is the first change for the backup
// reminder (import-export.md, Backup reminder); the samples of the first start are none.
test('a new song is saved and still there after a reload', async ({ page }) => {
  await openForm(page);
  expect(await hash(page)).toBe('#/new');
  for (const label of ['Title', 'Artist', 'Key', 'Text', 'Source']) await expect(field(page, label)).toHaveValue('');
  await expect(page.getByRole('radio', { name: 'Chords over lyrics' })).toBeChecked();
  await expect(page.getByRole('radio', { name: 'German — H, B' })).toBeChecked();

  await field(page, 'Title').fill('  Moja\tpieseň  ');
  await field(page, 'Artist').fill('Ja');
  await field(page, 'Key').fill('Ami');
  await page.getByRole('radio', { name: 'ChordPro' }).check();
  await page.getByRole('radio', { name: 'Not sure — chords shown as written' }).check();
  await field(page, 'Text').fill('\n\n[Ami]la  la\t[H7]la\n\n');
  await field(page, 'Source').fill('akordy.sk');
  expect(await backupState(page)).toBeNull();
  await save(page).click();

  await expect(page.getByRole('heading', { name: 'Moja pieseň' })).toBeVisible();
  expect(await hash(page)).toMatch(/^#\/song\/[0-9a-f-]{36}$/);
  await expect(page.locator('.chordpro-sheet')).toBeVisible();
  const added = (await storedSongs(page)).find((song) => song.title === 'Moja pieseň');
  expect(added).toMatchObject({ artist: 'Ja', key: 'Ami', format: 'chordpro', notation: 'unknown', text: '\n\n[Ami]la  la\t[H7]la\n\n', source: 'akordy.sk' });
  expect(added.updatedAt).toBe(added.createdAt);
  expect(added).not.toHaveProperty('importedAt');
  expect((await backupState(page)).changedAt).toBeGreaterThanOrEqual(Date.parse(added.createdAt));

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Moja pieseň' })).toBeVisible();
  await test.step('× in the Song view goes to the Songs screen, the form is not left in the history', async () => {
    await page.getByRole('button', { name: 'Close' }).click();
    await expect(songsHeading(page)).toBeVisible();
    expect(await hash(page)).toBe('');
    await expect(page.getByText('12 songs')).toBeVisible();
    // The Songs screen is the first entry again: one more Back leaves the app's history.
    expect(await page.evaluate(() => history.state)).toEqual({ index: 0, from: null });
  });
});

// Rule (Save fails): storage full — the form stays with everything typed and the
// message at the top; the next Save that works saves the song. Without storage, Save
// shows the same message.
test('a full storage keeps the text and shows the failure message', async ({ page }) => {
  await openForm(page);
  // The database is open by now, so only this save meets the full storage.
  await page.evaluate(() => {
    window.realPut = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = () => { throw new DOMException('The quota has been exceeded.', 'QuotaExceededError'); };
  });
  await field(page, 'Title').fill('Full');
  await field(page, 'Text').fill('G\nevery word typed');
  await save(page).click();

  const message = page.getByRole('alert');
  await expect(message).toHaveText("Could not save the song. The device's storage is full or not available. Your text is still here — copy it somewhere safe.");
  await expect(field(page, 'Title')).toHaveValue('Full');
  await expect(field(page, 'Text')).toHaveValue('G\nevery word typed');
  await expect(save(page)).toBeFocused();
  expect(await hash(page)).toBe('#/new');

  await page.evaluate(() => { IDBObjectStore.prototype.put = window.realPut; });
  await save(page).click();
  await expect(page.getByRole('heading', { name: 'Full' })).toBeVisible();

  await test.step('without storage Save shows the failure message', async () => {
    await page.addInitScript(() => {
      IDBFactory.prototype.open = () => { throw new DOMException('Storage is not allowed', 'SecurityError'); };
    });
    await page.goto('about:blank');
    await openForm(page);
    await field(page, 'Title').fill('Nowhere');
    await save(page).click();
    await expect(page.getByRole('alert')).toContainText('Could not save the song.');
    await expect(field(page, 'Title')).toHaveValue('Nowhere');
  });
});

// Rule (Help next to a field): "?" opens the help; Close, Escape and a tap outside
// close it; the form stays as it was.
test('the help opens and closes', async ({ page }) => {
  await openForm(page);
  await field(page, 'Title').fill('Typed');
  const formatHelp = page.getByRole('dialog', { name: 'Format' });
  const notationHelp = page.getByRole('dialog', { name: 'Notation' });

  await page.getByRole('button', { name: 'Help: Format' }).click();
  await expect(formatHelp).toBeVisible();
  await expect(formatHelp).toContainText('[G]Amazing [C]grace, how [G]sweet');
  await formatHelp.getByRole('button', { name: 'Close' }).click();
  await expect(formatHelp).toBeHidden();
  await expect(page.getByRole('button', { name: 'Help: Format' })).toBeFocused();

  await page.getByRole('button', { name: 'Help: Notation' }).click();
  await expect(notationHelp).toContainText('German — H is B, B is B flat.');
  await page.keyboard.press('Escape');
  await expect(notationHelp).toBeHidden();

  await page.getByRole('button', { name: 'Help: Notation' }).click();
  await expect(notationHelp).toBeVisible();
  await page.mouse.click(10, 10); // the backdrop above the bottom sheet
  await expect(notationHelp).toBeHidden();

  expect(await hash(page)).toBe('#/new');
  await expect(field(page, 'Title')).toHaveValue('Typed');
});
