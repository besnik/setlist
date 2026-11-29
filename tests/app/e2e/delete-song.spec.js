// Delete a song (product spec songs.md, "Manage songs (M5)": Delete, Save fails,
// Saved on the device): Delete song at the end of the edit form asks first; Delete
// removes the song for good (also a sample song, also after a reload) and shows the
// Songs screen, and the song's addresses then show the Songs screen too; Cancel,
// Escape and a tap outside keep the form as it was; a failed delete keeps the form;
// an empty songbook shows its own empty state.

import { test, expect } from '@playwright/test';

const field = (page, label) => page.getByLabel(label, { exact: true });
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

// Rule (Delete): Cancel, Escape and a tap outside close the question and leave the
// form as it was, with what is typed; nothing is deleted.
for (const [name, close] of [
  ['Cancel', (page) => question(page).getByRole('button', { name: 'Cancel' }).click()],
  ['Escape', (page) => page.keyboard.press('Escape')],
  ['a tap outside', (page) => page.mouse.click(5, 5)],
]) {
  test(`${name} in the delete question keeps the form`, async ({ page }) => {
    await openForm(page);
    await field(page, 'Artist').fill('typed, not saved');
    await deleteButton(page).click();
    await expect(question(page)).toBeVisible();
    await close(page);

    await expect(question(page)).toBeHidden();
    await expect(page.getByRole('heading', { name: 'Edit song' })).toBeVisible();
    await expect(field(page, 'Artist')).toHaveValue('typed, not saved');
    await expect(deleteButton(page)).toBeFocused();
    expect(await hash(page)).toBe(`#/song/${GRACE}/edit`);
    expect(await storeRequest(page, 'get', GRACE)).toMatchObject({ title: 'Amazing Grace', artist: 'Traditional' });
  });
}

// Rule (Save fails): a delete that fails closes the question, keeps the form with
// what is typed and shows the failure message; a later Delete that works deletes.
test('a failed delete keeps the form and shows the failure message', async ({ page }) => {
  await openForm(page);
  // The database is open by now, so only this delete meets the failure.
  await page.evaluate(() => {
    window.realDelete = IDBObjectStore.prototype.delete;
    IDBObjectStore.prototype.delete = () => { throw new DOMException('The quota has been exceeded.', 'QuotaExceededError'); };
  });
  await field(page, 'Text').fill('G\nevery word typed');
  await deleteButton(page).click();
  await question(page).getByRole('button', { name: 'Delete' }).click();

  await expect(question(page)).toBeHidden();
  await expect(page.getByRole('alert')).toHaveText("Could not delete the song. The device's storage is full or not available. Your text is still here — copy it somewhere safe.");
  await expect(field(page, 'Text')).toHaveValue('G\nevery word typed');
  await expect(deleteButton(page)).toBeFocused();
  expect(await hash(page)).toBe(`#/song/${GRACE}/edit`);

  await page.evaluate(() => { IDBObjectStore.prototype.delete = window.realDelete; });
  await deleteButton(page).click();
  await question(page).getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByText('6 songs')).toBeVisible();
});

// Rules (Saved on the device, Save fails): without storage (the sample songs in
// memory), Delete shows the failure message.
test('without storage Delete shows the failure message', async ({ page }) => {
  await page.addInitScript(() => {
    IDBFactory.prototype.open = () => { throw new DOMException('Storage is not allowed', 'SecurityError'); };
  });
  await openForm(page);
  await deleteButton(page).click();
  await question(page).getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByRole('alert')).toContainText('Could not delete the song.');
  await expect(field(page, 'Title')).toHaveValue('Amazing Grace');
});

// Rule (Delete): with no songs at all, the Songs screen shows "0 songs" and "No songs
// yet. Tap + to add one.", also while a search text is typed.
test('an empty songbook shows its empty state', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  await storeRequest(page, 'clear');
  await page.reload();

  await expect(page.getByText('0 songs')).toBeVisible();
  const empty = page.getByText('No songs yet. Tap + to add one.');
  await expect(empty).toBeVisible();
  await page.getByRole('searchbox', { name: 'Search songs' }).fill('grace');
  await expect(empty).toBeVisible();
  await expect(page.getByText('No songs found.')).toHaveCount(0);
});
