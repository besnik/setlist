// Delete a song (product spec songs.md, "Manage songs (M5)": Delete, Save fails,
// Saved on the device): Delete song at the end of the edit form asks first; Delete
// removes the song for good (also a sample song, also after a reload) and shows the
// Songs screen, and the song's addresses then show the Songs screen too. Closing the
// question and a failed delete are tested once, with the help dialog and the song form
// (add-song.spec.js); the empty songbook is a unit test (songs.test.js).

import { test, expect } from '@playwright/test';

const songsHeading = (page) => page.getByRole('heading', { name: 'Songs' });
const deleteButton = (page) => page.getByRole('button', { name: 'Delete song' });
const question = (page) => page.getByRole('dialog', { name: 'Delete “Amazing Grace”?' });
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

const GRACE = 'sample-amazing-grace';

// Opens Amazing Grace from the Songs screen and then its edit form.
async function openForm(page) {
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  await page.getByRole('link', { name: /Amazing Grace/ }).click();
  await page.getByRole('link', { name: 'Edit song' }).click();
  await expect(page.getByRole('heading', { name: 'Edit song' })).toBeVisible();
}

// Rules (Delete, Saved on the device): the question names the song, Cancel has the
// focus; Delete removes the song and shows the Songs screen; a deleted sample song
// does not come back after a reload; Back reaches the song's Song view entry, which
// shows the Songs screen, as does a typed address of the song or its edit form.
test('a deleted song is gone, also after a reload and by Back', async ({ page }) => {
  await openForm(page);
  await deleteButton(page).click();
  await expect(question(page)).toBeVisible();
  await expect(question(page)).toContainText('This cannot be undone.');
  await expect(question(page).getByRole('button', { name: 'Cancel' })).toBeFocused();
  await question(page).getByRole('button', { name: 'Delete' }).click();

  await expect(songsHeading(page)).toBeVisible();
  await expect(page.getByText('6 songs')).toBeVisible();
  await expect(page.getByRole('link', { name: /Amazing Grace/ })).toHaveCount(0);
  expect(await hash(page)).toBe('');
  expect(await storeRequest(page, 'get', GRACE)).toBeUndefined();

  // Back: the Song view's entry of the deleted song shows the Songs screen.
  await page.goBack();
  await expect.poll(() => hash(page)).toBe('');
  await expect(page.getByText('6 songs')).toBeVisible();

  await page.reload();
  await expect(page.getByText('6 songs')).toBeVisible();
  await expect(page.getByRole('link', { name: /Amazing Grace/ })).toHaveCount(0);

  // The Songs screen is already shown before each address, so wait for the address
  // to change back: the app reads the song from the database first.
  for (const address of [`#/song/${GRACE}`, `#/song/${GRACE}/edit`]) {
    await page.goto(`./${address}`);
    await expect(songsHeading(page)).toBeVisible();
    await expect.poll(() => hash(page)).toBe('');
  }
});
