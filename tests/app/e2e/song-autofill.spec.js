// Autofill of the New song form (product spec songs.md, "Bringing songs in (M11)":
// Start block, Autofill, Undo paste; UX "Start block of the New song form"): a paste
// that becomes the whole text of the Text field fills the form from the text's header;
// typed fields and choices made by hand are kept; Undo paste puts the form back until
// the next change; a pasted form has unsaved changes; a Source filled by autofill sets
// the date of import; the edit form has no autofill; the block fits 320 px.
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
});

const fromText = (page, id) => page.locator(`#${id}-from-text`);
const marks = (page) => page.locator('.song-form__from-text:visible');

// Rule (Autofill): the fields filled from the text are marked "from text" (also for a
// screen reader) until they are changed by hand; a failed Save keeps the marks; Undo
// paste removes them.
test('the filled fields are marked "from text" until changed by hand', async ({ page }) => {
  await openNewForm(page);
  await expect(marks(page)).toHaveCount(0);
  await paste(page, 'Text', OTHER);
  await expect(marks(page)).toHaveCount(4);
  await expect(field(page, 'Title')).toHaveAccessibleDescription('from text');
  await expect(page.getByRole('radiogroup', { name: 'Notation' })).toHaveAccessibleDescription('from text');
  await expect(fromText(page, 'song-artist')).toBeHidden();

  await field(page, 'Title').fill('Typed');
  await expect(fromText(page, 'song-title')).toBeHidden();
  await expect(field(page, 'Title')).toHaveAccessibleDescription('');
  await radio(page, 'German — H, B').click();
  await expect(fromText(page, 'song-notation')).toBeHidden();
  await expect(marks(page)).toHaveCount(2);

  await field(page, 'Title').fill('');
  await save(page).click();
  await expect(page.getByText('Enter a title.')).toBeVisible();
  await expect(fromText(page, 'song-key')).toBeVisible();
  await expect(field(page, 'Title')).toHaveAccessibleDescription('Enter a title.');
});

test('Undo paste removes the marks', async ({ page }) => {
  await openNewForm(page);
  await paste(page, 'Text', OTHER);
  await undoButton(page).click();
  await expect(marks(page)).toHaveCount(0);
  await expect(field(page, 'Title')).toHaveAccessibleDescription('');
});

// Rule (Autofill): a dropped text runs autofill as a paste does.
test('a text dropped into the empty Text fills the form', async ({ page }) => {
  await openNewForm(page);
  await paste(page, 'Text', OTHER, { inputType: 'insertFromDrop' });
  await expect(field(page, 'Title')).toHaveValue('Other song');
  await expect(status(page)).toHaveText('Text pasted. Filled in: Title, Key, Format, Notation.');
});

// Rule (Autofill): a typed Title and a format chosen by hand are kept.
test('a typed field and a choice made by hand are kept', async ({ page }) => {
  await openNewForm(page);
  await field(page, 'Title').fill('My own title');
  // Already the default: a tap on it is a choice by hand all the same.
  await radio(page, 'Chords over lyrics').click();
  await paste(page, 'Text', await contractExample());
  await expect(field(page, 'Title')).toHaveValue('My own title');
  await expect(radio(page, 'Chords over lyrics')).toBeChecked();
  await expect(field(page, 'Artist')).toHaveValue('Traditional');
  await expect(status(page)).toHaveText('Text pasted. Filled in: Artist, Key, Notation, Source.');
});

// Rule (Autofill): a second text pasted over the whole first one refreshes the
// fields autofill filled, keeps those changed by hand, and leaves a field the new
// header has no value for as it is.
test('a second text over the whole first one refreshes the filled fields', async ({ page }) => {
  await openNewForm(page);
  await paste(page, 'Text', await contractExample());
  await field(page, 'Artist').fill('Me');
  await paste(page, 'Text', OTHER, { select: 'all' });
  await expect(status(page)).toHaveText('Text pasted. Filled in: Title, Key, Notation.');
  await expect(field(page, 'Title')).toHaveValue('Other song');
  await expect(field(page, 'Artist')).toHaveValue('Me');
  await expect(field(page, 'Key')).toHaveValue('D');
  await expect(radio(page, 'Not sure — chords shown as written')).toBeChecked();
  await expect(field(page, 'Source')).toHaveValue('example.org');
  await expect(field(page, 'Text')).toHaveValue(OTHER);
});

// Rule (Autofill): a paste into a part of the text only pastes.
test('a paste into a part of the text fills nothing', async ({ page }) => {
  await openNewForm(page);
  await field(page, 'Text').fill('la la\n');
  await expect(status(page)).toHaveText('Song text in the form.');
  await paste(page, 'Text', await contractExample());
  await expect(field(page, 'Title')).toHaveValue('');
  await expect(radio(page, 'Chords over lyrics')).toBeChecked();
  await expect(status(page)).toHaveText('Song text in the form.');
  await expect(undoButton(page)).toHaveCount(0);

  await paste(page, 'Text', OTHER, { select: [0, 2] });
  await expect(field(page, 'Title')).toHaveValue('');
});

// Rules (Start block): typing switches to the result line, emptying the Text back.
test('typing shows the result line and emptying the text the paste area', async ({ page }) => {
  await openNewForm(page);
  await field(page, 'Text').pressSequentially('G');
  await expect(status(page)).toHaveText('Song text in the form.');
  await expect(pasteHeading(page)).toHaveCount(0);
  await field(page, 'Text').press('Backspace');
  await expect(pasteHeading(page)).toBeVisible();
  await expect(status(page)).toHaveText('');
});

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

  // The filled fields came back as not filled: a new text fills the empty ones again.
  await paste(page, 'Text', OTHER);
  await field(page, 'Title').fill('Typed');
  await expect(undoButton(page)).toHaveCount(0);
  await expect(field(page, 'Key')).toHaveValue('Am');
});

// Rule (Undo paste): choosing a radio is a change too: Undo paste is gone.
test('a radio chosen after a paste ends Undo paste', async ({ page }) => {
  await openNewForm(page);
  await paste(page, 'Text', OTHER);
  await expect(undoButton(page)).toBeVisible();
  await radio(page, 'German — H, B').click();
  await expect(undoButton(page)).toHaveCount(0);
  await expect(status(page)).toHaveText('Text pasted. Filled in: Title, Key, Format, Notation.');
});

// Rules (Song form, Undo paste): a Save that finds a problem draws the form again
// and keeps the block's status and Undo paste.
test('a failed check at Save keeps the status and Undo paste', async ({ page }) => {
  await openNewForm(page);
  await paste(page, 'Text', '{artist: Someone}\n[G]la');
  await save(page).click();
  await expect(page.getByText('Enter a title.')).toBeVisible();
  await expect(status(page)).toHaveText('Text pasted. Filled in: Artist, Format.');
  await undoButton(page).click();
  await expect(field(page, 'Artist')).toHaveValue('');
  await expect(pasteHeading(page)).toBeVisible();
});

// Rule (Undo paste): Undo of a text that replaced an earlier one brings that text
// and its filled fields back, which a new paste still refreshes.
test('Undo of a second paste brings the first text back', async ({ page }) => {
  const example = await contractExample();
  await openNewForm(page);
  await paste(page, 'Text', example);
  await paste(page, 'Text', OTHER, { select: 'all' });
  await undoButton(page).click();
  await expect(field(page, 'Text')).toHaveValue(example);
  await expect(field(page, 'Title')).toHaveValue('Amazing Grace');
  await expect(radio(page, 'International — B, Bb')).toBeChecked();
  await expect(status(page)).toHaveText('Text pasted. Filled in: Title, Artist, Key, Format, Notation, Source.');
  await expect(undoButton(page)).toHaveCount(0);
  await paste(page, 'Text', OTHER, { select: 'all' });
  await expect(field(page, 'Title')).toHaveValue('Other song');
});

// Rule (Undo paste): pasted and filled fields are unsaved changes.
test('Cancel after a paste asks to discard the changes', async ({ page }) => {
  await openNewForm(page);
  await paste(page, 'Text', OTHER);
  await page.getByRole('button', { name: 'Cancel' }).click();
  const question = page.getByRole('dialog', { name: 'Discard changes?' });
  await expect(question).toBeVisible();
  await question.getByRole('button', { name: 'Keep editing' }).click();
  await expect(field(page, 'Title')).toHaveValue('Other song');
  await undoButton(page).click();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('heading', { name: 'Songs' })).toBeVisible();
});

// Rules (Undo paste, Song form): a source typed by hand, or filled and then changed
// by hand, sets no date of import.
test('only a source filled by autofill sets the date of import', async ({ page }) => {
  await openNewForm(page);
  await paste(page, 'Text', await contractExample());
  await field(page, 'Title').fill('Changed source');
  await field(page, 'Source').fill('akordy.sk');
  await save(page).click();
  await expect(page.getByRole('heading', { name: 'Changed source' })).toBeVisible();
  const song = (await storedSongs(page)).find((stored) => stored.title === 'Changed source');
  expect(song.source).toBe('akordy.sk');
  expect(song).not.toHaveProperty('importedAt');
});

// Rule (Undo paste): the edit form has no start block and no autofill.
test('the edit form only pastes', async ({ page }) => {
  await page.goto('./#/song/sample-amazing-grace/edit');
  await expect(page.getByRole('heading', { name: 'Edit song' })).toBeVisible();
  await expect(pasteHeading(page)).toHaveCount(0);
  await expect(status(page)).toHaveCount(0);
  await expect(marks(page)).toHaveCount(0);
  await paste(page, 'Text', OTHER, { select: 'all' });
  await expect(field(page, 'Title')).toHaveValue('Amazing Grace');
  await expect(field(page, 'Key')).not.toHaveValue('D');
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

// UX (Start block): both states fit a 320 px phone without sideways scrolling.
test('the start block fits 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await openNewForm(page);
  const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  await expect(pasteHeading(page)).toBeInViewport();
  expect(await fits()).toBe(true);
  await paste(page, 'Text', await contractExample());
  const box = await undoButton(page).boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
  expect(box.x + box.width).toBeLessThanOrEqual(320 - 16);
  expect(await fits()).toBe(true);
});
