// Add a song (product spec songs.md, "Manage songs (M5)": Add, Song form, Help next
// to a field, Save fails, Security; UX "Song form screen"): the Add button opens the
// empty form, Save keeps the song after a reload and puts its Song view in the form's
// place in the history, Cancel saves nothing, a problem in a field or a failed save
// keeps everything typed, the help opens and closes, and typed markup stays text.

import { test, expect } from '@playwright/test';

const addButton = (page) => page.getByRole('link', { name: 'Add song' });
const save = (page) => page.getByRole('button', { name: 'Save' });
const field = (page, label) => page.getByLabel(label, { exact: true });
const songsHeading = (page) => page.getByRole('heading', { name: 'Songs' });
const hash = (page) => page.evaluate(() => location.hash);
const storedSongs = (page) => page.evaluate(() => new Promise((resolve, reject) => {
  const open = indexedDB.open('setlist');
  open.onerror = () => reject(open.error);
  open.onsuccess = () => {
    const request = open.result.transaction('songs').objectStore('songs').getAll();
    request.onsuccess = () => { open.result.close(); resolve(request.result); };
  };
}));

// Opens the add form from the Songs screen.
async function openForm(page) {
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  await addButton(page).click();
  await expect(page.getByRole('heading', { name: 'New song' })).toBeVisible();
}

// Rules (Add, Song form, Saved on the device): + opens the empty form at #/new
// (`plain`, `german`); Save cleans the one-line fields, keeps the text exactly as
// typed (empty lines at the start and the end too) and opens the new song's Song
// view; after a reload the song is still there.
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
  await save(page).click();

  await expect(page.getByRole('heading', { name: 'Moja pieseň' })).toBeVisible();
  expect(await hash(page)).toMatch(/^#\/song\/[0-9a-f-]{36}$/);
  await expect(page.locator('.chordpro-sheet')).toBeVisible();
  const added = (await storedSongs(page)).find((song) => song.title === 'Moja pieseň');
  expect(added).toMatchObject({ artist: 'Ja', key: 'Ami', format: 'chordpro', notation: 'unknown', text: '\n\n[Ami]la  la\t[H7]la\n\n', source: 'akordy.sk' });
  expect(added.updatedAt).toBe(added.createdAt);
  expect(added).not.toHaveProperty('importedAt');

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Moja pieseň' })).toBeVisible();
  await page.goto('./');
  await expect(page.getByText('8 songs')).toBeVisible();
});

// Rule (Add): the form is not left in the history — × and Back in the new song's
// Song view go to the Songs screen, as if the song had been opened from the list.
for (const [name, close] of [
  ['the close button', (page) => page.getByRole('button', { name: 'Close' }).click()],
  ['Back', (page) => page.goBack()],
]) {
  test(`after Save, ${name} in the Song view goes to the Songs screen`, async ({ page }) => {
    await openForm(page);
    await field(page, 'Title').fill('Nová');
    await save(page).click();
    await expect(page.getByRole('heading', { name: 'Nová' })).toBeVisible();

    await close(page);
    await expect(songsHeading(page)).toBeVisible();
    expect(await hash(page)).toBe('');
    await expect(page.getByText('8 songs')).toBeVisible();
    // The Songs screen is the first entry again: one more Back leaves the app's history.
    expect(await page.evaluate(() => history.state)).toEqual({ index: 0, from: null });
  });
}

// Rule (Add): Cancel closes the form without saving and shows the previous screen;
// opened by its address, the Songs screen in its place.
test('Cancel saves nothing and goes back', async ({ page }) => {
  await openForm(page);
  await field(page, 'Title').fill('Not saved');
  await page.getByRole('button', { name: 'Cancel' }).click();
  await page.getByRole('button', { name: 'Discard' }).click(); // unsaved-changes.spec.js
  await expect(songsHeading(page)).toBeVisible();
  await expect(page.getByText('7 songs')).toBeVisible();

  // A typed address is a new document: a goto from the loaded app would only change its hash.
  await page.goto('about:blank');
  await page.goto('./#/new');
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(songsHeading(page)).toBeVisible();
  expect(await hash(page)).toBe('');
  expect(await page.evaluate(() => history.state)).toEqual({ index: 0, from: null });
  expect(await storedSongs(page)).toHaveLength(7);
});

// Router history state (spec notes): an entry remembers where it was opened from,
// also after Back, Forward and a reload, so Cancel still goes back to the Songs screen.
test('the form remembers where it came from after Back, Forward and a reload', async ({ page }) => {
  await openForm(page);
  expect(await page.evaluate(() => history.state)).toEqual({ index: 1, from: 'songs' });
  await page.goBack();
  await expect(songsHeading(page)).toBeVisible();
  await page.goForward();
  await expect(page.getByRole('heading', { name: 'New song' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'New song' })).toBeVisible();
  expect(await page.evaluate(() => history.state)).toEqual({ index: 1, from: 'songs' });

  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(songsHeading(page)).toBeVisible();
  expect(await page.evaluate(() => history.state)).toEqual({ index: 0, from: null });
});

// Rule (Song form): an empty title (or only spaces) saves nothing; the message
// shows below the title and the title gets the focus.
test('the title is required', async ({ page }) => {
  await openForm(page);
  await field(page, 'Title').fill('   ');
  await field(page, 'Text').fill('kept text');
  await save(page).click();

  await expect(page.getByText('Enter a title.')).toBeVisible();
  await expect(field(page, 'Title')).toBeFocused();
  await expect(field(page, 'Title')).toHaveAttribute('aria-invalid', 'true');
  await expect(field(page, 'Text')).toHaveValue('kept text');
  expect(await hash(page)).toBe('#/new');
  expect(await storedSongs(page)).toHaveLength(7);
});

// Rule (Song form): a field longer than its maximum (an emoji counts as 2) saves
// nothing and says how long it is; typing is never cut off; the first such field
// gets the focus. At the maximum it saves.
test('a too long field is reported, not cut off', async ({ page }) => {
  await openForm(page);
  const title = `${'a'.repeat(199)}🎸`; // 201 characters
  await field(page, 'Title').fill(title);
  await field(page, 'Source').fill('s'.repeat(101));
  await save(page).click();

  await expect(page.getByText('Too long: 201 characters, at most 200.')).toBeVisible();
  await expect(page.getByText('Too long: 101 characters, at most 100.')).toBeVisible();
  await expect(field(page, 'Title')).toBeFocused();
  await expect(field(page, 'Title')).toHaveValue(title);
  expect(await storedSongs(page)).toHaveLength(7);

  await field(page, 'Title').fill(`${'a'.repeat(198)}🎸`); // 200 characters
  await field(page, 'Source').fill('s'.repeat(100));
  await save(page).click();
  await expect(page.locator('.song-header h1')).toHaveText(`${'a'.repeat(198)}🎸`);
});

// Rule (Save fails): storage full — the form stays with everything typed and the
// message at the top; the next Save that works saves the song.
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
});

// Rule (Saved on the device): without storage, Save shows the failure message.
test('without storage Save shows the failure message', async ({ page }) => {
  await page.addInitScript(() => {
    IDBFactory.prototype.open = () => { throw new DOMException('Storage is not allowed', 'SecurityError'); };
  });
  await openForm(page);
  await field(page, 'Title').fill('Nowhere');
  await save(page).click();
  await expect(page.getByRole('alert')).toContainText('Could not save the song.');
  await expect(field(page, 'Title')).toHaveValue('Nowhere');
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

// Rule (Song form): the page never scrolls sideways at 320 px; a long line scrolls
// inside the text field, which does not wrap it.
test('no sideways page scroll at 320 px with a long line', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await openForm(page);
  await field(page, 'Text').fill(`${'G   C   D   '.repeat(20)}\nla`);
  await field(page, 'Title').fill('x'.repeat(300));
  await save(page).click();

  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  const text = field(page, 'Text');
  expect(await text.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true);
  await expect(text).toHaveCSS('white-space', 'pre');
  await expect(text).toHaveCSS('font-family', /JetBrains Mono/);
});

// Rule (Security): markup typed into the fields of a new song is shown as text in the
// list and the Song view; nothing in it runs or becomes an element.
test('attack strings in a new song are shown as text', async ({ page }) => {
  const dialogs = [];
  page.on('dialog', async (dialog) => { dialogs.push(dialog.message()); await dialog.dismiss(); });
  const attack = '"><img src=x onerror=alert(1)><script>alert(2)</script>';
  await openForm(page);
  await field(page, 'Title').fill(`T ${attack}`);
  await field(page, 'Artist').fill(`A ${attack}`);
  await field(page, 'Key').fill('<b>x</b>');
  await field(page, 'Text').fill(`</textarea><script>alert(3)</script>\n${attack}`);
  await field(page, 'Source').fill('javascript:alert(4)');
  await save(page).click();

  await expect(page.locator('.song-header h1')).toHaveText(`T ${attack}`);
  await expect(page.locator('.song-header__artist')).toHaveText(`A ${attack}`);
  await expect(page.locator('.song-header .key-chip')).toHaveText('<b>x</b>▾') // the key chip is the Transpose button (T-100);
  await expect(page.locator('.song-sheet')).toContainText('</textarea><script>alert(3)</script>');
  await expect(page.locator('.song-source')).toHaveText('Source: javascript:alert(4)');
  await page.getByRole('button', { name: 'Close' }).click();
  const row = page.locator('.song-row', { hasText: 'T "><img' });
  await expect(row.locator('.song-row__title')).toHaveText(`T ${attack}`);
  await expect(row.locator('.song-row__artist')).toHaveText(`A ${attack}`);

  expect(await page.locator('#app img, #app script, #app b').count()).toBe(0);
  expect(dialogs).toEqual([]);
});
