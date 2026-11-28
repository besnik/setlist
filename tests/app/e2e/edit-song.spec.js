// Edit a song (product spec songs.md, "Manage songs (M5)": Edit, Song form, Save
// fails): the Edit button in the Song view opens the form filled with the song, Save
// keeps the changes after a reload and goes back to the Song view without leaving the
// form in the history, a save without changes keeps the edited time, an unknown song
// shows the Songs screen, and a song deleted in another tab is saved again.

import { test, expect } from '@playwright/test';

const save = (page) => page.getByRole('button', { name: 'Save' });
const field = (page, label) => page.getByLabel(label, { exact: true });
const songsHeading = (page) => page.getByRole('heading', { name: 'Songs' });
const formHeading = (page) => page.getByRole('heading', { name: 'Edit song' });
const idLine = (page) => page.locator('.song-form__id-line');
const hash = (page) => page.evaluate(() => location.hash);

// Runs one request on the songs store of the app's database, in the page.
const storeRequest = (page, method, arg) => page.evaluate(([method, arg]) => new Promise((resolve, reject) => {
  const open = indexedDB.open('setlist');
  open.onerror = () => reject(open.error);
  open.onsuccess = () => {
    const request = open.result.transaction('songs', 'readwrite').objectStore('songs')[method](arg);
    request.onsuccess = () => { open.result.close(); resolve(request.result); };
    request.onerror = () => reject(request.error);
  };
}), [method, arg]);
const storedSong = (page, id) => storeRequest(page, 'get', id);

const GRACE = 'sample-amazing-grace';

// Opens Amazing Grace from the Songs screen and then its edit form.
async function openForm(page) {
  await page.goto('./');
  await page.getByRole('link', { name: /Amazing Grace/ }).click();
  await page.getByRole('link', { name: 'Edit song' }).click();
  await expect(formHeading(page)).toBeVisible();
}

// Rules (Edit, Saved on the device): Edit opens the form filled with the song at
// #/song/<id>/edit; Save keeps the changes, sets the edited time and keeps the added
// time; the Song view and, after a reload, the edit form show them.
test('an edited song is saved and still there after a reload', async ({ page }) => {
  await openForm(page);
  expect(await hash(page)).toBe(`#/song/${GRACE}/edit`);
  const before = await storedSong(page, GRACE);
  await expect(field(page, 'Title')).toHaveValue('Amazing Grace');
  await expect(field(page, 'Artist')).toHaveValue('Traditional');
  await expect(field(page, 'Key')).toHaveValue('G');
  await expect(field(page, 'Text')).toHaveValue(before.text);
  await expect(field(page, 'Source')).toHaveValue(before.source ?? '');
  await expect(page.getByRole('radio', { name: 'Chords over lyrics' })).toBeChecked();
  await expect(page.getByRole('radio', { name: 'International — B, Bb' })).toBeChecked();
  await expect(idLine(page)).toHaveText(/^ID sample-amazing-grace · added \d{1,2} \w{3,4} \d{4}$/);

  await field(page, 'Title').fill('Amazing Grace (in A)');
  await field(page, 'Key').fill('A');
  await page.getByRole('radio', { name: 'German — H, B' }).check();
  await save(page).click();

  await expect(page.getByRole('heading', { name: 'Amazing Grace (in A)' })).toBeVisible();
  expect(await hash(page)).toBe(`#/song/${GRACE}`);
  const after = await storedSong(page, GRACE);
  expect(after).toMatchObject({ title: 'Amazing Grace (in A)', key: 'A', notation: 'german', text: before.text, createdAt: before.createdAt });
  expect(after.updatedAt > before.updatedAt).toBe(true);

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Amazing Grace (in A)' })).toBeVisible();
  await page.getByRole('link', { name: 'Edit song' }).click();
  await expect(field(page, 'Title')).toHaveValue('Amazing Grace (in A)');
  await expect(idLine(page)).toHaveText(/^ID sample-amazing-grace · added .+ · edited .+$/);
});

// Rule (Edit): the form is not left in the history — given Songs → Song view → Edit →
// Save, then ×, Escape or Back in the Song view go to the Songs screen.
for (const [name, close] of [
  ['the close button', (page) => page.getByRole('button', { name: 'Close' }).click()],
  ['Escape', (page) => page.keyboard.press('Escape')],
  ['Back', (page) => page.goBack()],
]) {
  test(`after Save, ${name} in the Song view goes to the Songs screen`, async ({ page }) => {
    await openForm(page);
    await field(page, 'Artist').fill('John Newton');
    await save(page).click();
    await expect(page.getByText('John Newton')).toBeVisible();

    await close(page);
    await expect(songsHeading(page)).toBeVisible();
    expect(await hash(page)).toBe('');
    await expect(page.getByText('John Newton')).toBeVisible();
    // The Songs screen is the first entry again: one more Back leaves the app's history.
    expect(await page.evaluate(() => history.state)).toEqual({ index: 0, from: null });
  });
}

// Rule (Edit): given no changes after cleaning (a space at the end of the title), Save
// shows the Song view again and the stored song stays exactly as it was.
test('Save without changes keeps the edited time', async ({ page }) => {
  await openForm(page);
  const before = await storedSong(page, GRACE);
  await field(page, 'Title').fill('Amazing Grace  ');
  await save(page).click();
  await expect(page.getByRole('heading', { name: 'Amazing Grace' })).toBeVisible();
  expect(await hash(page)).toBe(`#/song/${GRACE}`);
  expect(await storedSong(page, GRACE)).toEqual(before);
  await page.getByRole('button', { name: 'Close' }).click();
  await expect(songsHeading(page)).toBeVisible();
});

// Rule (Edit): the edit address of a song that does not exist shows the Songs screen
// and the address becomes the Songs screen's.
test('the edit address of an unknown song shows the Songs screen', async ({ page }) => {
  await page.goto('./#/song/no-such-song/edit');
  await expect(songsHeading(page)).toBeVisible();
  expect(await hash(page)).toBe('');
});

// Cancel goes back to the Song view without saving; opened by its address, the
// form's Cancel shows the song in its place (its × then shows the Songs screen).
test('Cancel saves nothing and shows the song', async ({ page }) => {
  await openForm(page);
  await field(page, 'Title').fill('Not saved');
  await page.getByRole('button', { name: 'Cancel' }).click();
  await page.getByRole('button', { name: 'Discard' }).click(); // unsaved-changes.spec.js
  await expect(page.getByRole('heading', { name: 'Amazing Grace' })).toBeVisible();
  expect(await hash(page)).toBe(`#/song/${GRACE}`);

  await page.goto('about:blank');
  await page.goto(`./#/song/${GRACE}/edit`);
  await expect(formHeading(page)).toBeVisible();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('heading', { name: 'Amazing Grace' })).toBeVisible();
  expect(await hash(page)).toBe(`#/song/${GRACE}`);
  await page.getByRole('button', { name: 'Close' }).click();
  await expect(songsHeading(page)).toBeVisible();
  expect((await storedSong(page, GRACE)).title).toBe('Amazing Grace');
});

// Rule (Save fails): given the song was deleted in another tab while its edit form is
// open, Save saves it again — nothing typed is lost.
test('a song deleted in another tab is saved again', async ({ page, context }) => {
  await openForm(page);
  const other = await context.newPage();
  await other.goto('./');
  await expect(other.getByText('7 songs')).toBeVisible();
  await storeRequest(other, 'delete', GRACE);
  await other.close();
  expect(await storedSong(page, GRACE)).toBeUndefined();

  await field(page, 'Title').fill('Amazing Grace again');
  await save(page).click();
  await expect(page.getByRole('heading', { name: 'Amazing Grace again' })).toBeVisible();
  const saved = await storedSong(page, GRACE);
  expect(saved.title).toBe('Amazing Grace again');
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
});
