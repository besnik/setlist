// Autofill of the New song form (product spec songs.md, "Bringing songs in (M11)":
// Start block, Autofill, Undo paste; UX "Start block of the New song form"): a paste
// that becomes the whole text of the Text field fills the form from the text's header;
// typed fields and choices made by hand are kept; Undo paste puts the form back until
// the next change; a Source filled by autofill sets the date of import. The rules of
// autofill itself are in tests/app/unit/song-autofill.test.js, the block's texts and
// marks in start-block.test.js.
//
// A paste is made in the page with the events a browser sends (beforeinput and input
// with inputType insertFromPaste), so it works the same in every browser; one test
// pastes for real with the keyboard in Chromium.

import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const field = (page, label) => page.getByLabel(label, { exact: true });
const radio = (page, name) => page.getByRole('radio', { name });
const status = (page) => page.getByRole('status');
const undoButton = (page) => page.getByRole('button', { name: 'Undo paste' });
const pasteHeading = (page) => page.getByRole('heading', { name: 'Paste a song' });
const save = (page) => page.getByRole('button', { name: 'Save' });
const storedSongs = (page) => page.evaluate(() => new Promise((resolve, reject) => {
  const open = indexedDB.open('setlist');
  open.onerror = () => reject(open.error);
  open.onsuccess = () => {
    const request = open.result.transaction('songs').objectStore('songs').getAll();
    request.onsuccess = () => { open.result.close(); resolve(request.result); };
  };
}));

// The example of the contract, read from the document itself.
async function contractExample() {
  const contract = await readFile(new URL('../../../docs/product/chordpro-contract.md', import.meta.url), 'utf8');
  return /## Example\s+```\n([\s\S]*?)```/.exec(contract)[1];
}

const OTHER = '{title: Other song}\n{key: D}\n{x_notation: unknown}\n\n[D]la la';

// Opens the add form from the Songs screen.
async function openNewForm(page) {
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  await page.getByRole('link', { name: 'Add song' }).click();
  await expect(page.getByRole('heading', { name: 'New song' })).toBeVisible();
}

/**
 * Pastes a text into a field as a browser does: beforeinput, the text in place of
 * the selection, input. `select`: 'all', [start, end], or the end of the text.
 */
async function paste(page, label, text, { select = 'end', inputType = 'insertFromPaste' } = {}) {
  await field(page, label).evaluate((element, { text, select, inputType }) => {
    element.focus();
    if (select === 'all') element.select();
    else if (Array.isArray(select)) element.setSelectionRange(select[0], select[1]);
    else element.setSelectionRange(element.value.length, element.value.length);
    element.dispatchEvent(new InputEvent('beforeinput', { inputType, bubbles: true, cancelable: true }));
    const { selectionStart: start, selectionEnd: end, value } = element;
    element.value = value.slice(0, start) + text + value.slice(end);
    element.setSelectionRange(start + text.length, start + text.length);
    element.dispatchEvent(new InputEvent('input', { inputType, bubbles: true }));
  }, { text, select, inputType });
}

const today = (page) => page.evaluate(() => {
  const now = new Date();
  const pad = (number) => String(number).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
});

// Rules (Start block, Autofill): the empty form shows the paste area; the contract's
// example pasted into the empty Text fills every field, the status says which, the
// focus stays in Text; Save keeps it with the date of import.
test('the contract example pasted into the empty Text fills the form', async ({ page }) => {
  const example = await contractExample();
  await openNewForm(page);
  await expect(pasteHeading(page)).toBeVisible();
  await expect(page.getByText('or fill in the song by hand')).toBeVisible();
  await expect(status(page)).toHaveText('');

  await paste(page, 'Text', example);
  await expect(status(page)).toHaveText('Text pasted. Filled in: Title, Artist, Key, Format, Notation, Source.');
  await expect(pasteHeading(page)).toHaveCount(0);
  await expect(undoButton(page)).toBeVisible();
  await expect(field(page, 'Title')).toHaveValue('Amazing Grace');
  await expect(field(page, 'Artist')).toHaveValue('Traditional');
  await expect(field(page, 'Key')).toHaveValue('G');
  await expect(radio(page, 'ChordPro')).toBeChecked();
  await expect(radio(page, 'International — B, Bb')).toBeChecked();
  await expect(field(page, 'Source')).toHaveValue('example.org');
  await expect(field(page, 'Text')).toHaveValue(example);
  await expect(field(page, 'Text')).toBeFocused();

  await save(page).click();
  await expect(page.getByRole('heading', { name: 'Amazing Grace' })).toBeVisible();
  const added = (await storedSongs(page)).find((song) => song.title === 'Amazing Grace' && song.source === 'example.org');
  expect(added).toMatchObject({ artist: 'Traditional', key: 'G', format: 'chordpro', notation: 'international', text: example, importedAt: await today(page) });

  await test.step('a source changed by hand sets no date of import', async () => {
    await page.goto('./#/new');
    await paste(page, 'Text', example);
    await expect(marks(page)).toHaveCount(6); // every filled field is marked "from text"
    await field(page, 'Title').fill('Changed source');
    await expect(marks(page)).toHaveCount(5); // a field changed by hand loses its mark
    await field(page, 'Source').fill('akordy.sk');
    await expect(marks(page)).toHaveCount(4);
    await save(page).click();
    await expect(page.getByRole('heading', { name: 'Changed source' })).toBeVisible();
    const song = (await storedSongs(page)).find((stored) => stored.title === 'Changed source');
    expect(song.source).toBe('akordy.sk');
    expect(song).not.toHaveProperty('importedAt');
  });
});

const marks = (page) => page.locator('.song-form__from-text:visible');

// Rules (Undo paste): Undo puts the whole form back as it was before the paste,
// one step; after a typed change it is no longer offered.
test('Undo paste puts the form back', async ({ page }) => {
  await openNewForm(page);
  await field(page, 'Key').fill('Am');
  await paste(page, 'Text', await contractExample());
  await undoButton(page).click();
  await expect(field(page, 'Text')).toHaveValue('');
  await expect(field(page, 'Title')).toHaveValue('');
  await expect(field(page, 'Key')).toHaveValue('Am');
  await expect(radio(page, 'Chords over lyrics')).toBeChecked();
  await expect(radio(page, 'German — H, B')).toBeChecked();
  await expect(pasteHeading(page)).toBeVisible();
  await expect(status(page)).toHaveText('');
  await expect(page.getByRole('button', { name: 'Paste from clipboard' })).toBeFocused();
  await expect(marks(page)).toHaveCount(0); // Undo paste removes the "from text" marks
  await expect(field(page, 'Title')).toHaveAccessibleDescription('');

  // The filled fields came back as not filled: a new text fills the empty ones again.
  await paste(page, 'Text', OTHER);
  await field(page, 'Title').fill('Typed');
  await expect(undoButton(page)).toHaveCount(0);
  await expect(field(page, 'Key')).toHaveValue('Am');

  await test.step('a text dropped into the empty Text fills the form as a paste does', async () => {
    await openNewForm(page); // a new page load: the form starts empty again
    await paste(page, 'Text', OTHER, { inputType: 'insertFromDrop' });
    await expect(field(page, 'Title')).toHaveValue('Other song');
    await expect(status(page)).toHaveText('Text pasted. Filled in: Title, Key, Format, Notation.');
  });
});

// A real paste with the keyboard sends the events the form listens to.
test('a paste with the keyboard fills the form', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'clipboard permissions are granted in Chromium only');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await openNewForm(page);
  await page.evaluate((text) => navigator.clipboard.writeText(text), OTHER);
  await field(page, 'Text').focus();
  await page.keyboard.press('ControlOrMeta+V');
  await expect(field(page, 'Text')).toHaveValue(OTHER);
  await expect(field(page, 'Title')).toHaveValue('Other song');
  await expect(status(page)).toHaveText('Text pasted. Filled in: Title, Key, Format, Notation.');
});
