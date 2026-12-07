// Edit a song (product spec songs.md, "Manage songs (M5)": Edit, Song form, Save
// fails): the Edit button in the Song view opens the form filled with the song, Save
// keeps the changes after a reload and goes back to the Song view. What is shared with
// the add form (× after Save, Save fails, a song deleted in another tab) is tested once:
// add-song.spec.js, storage.spec.js; "nothing changed" is a unit test (song-fields.test.js).

import { test, expect } from '@playwright/test';

const save = (page) => page.getByRole('button', { name: 'Save' });
const field = (page, label) => page.getByLabel(label, { exact: true });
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
