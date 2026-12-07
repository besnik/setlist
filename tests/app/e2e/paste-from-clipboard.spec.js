// Paste from clipboard in the New song form (product spec songs.md, "Bringing songs in
// (M11)": Start block, Paste from clipboard, Undo paste; UX "Start block of the New
// song form"): the button reads the clipboard on the tap and pastes its text as the
// whole text, so the form fills itself; Paste again asks Replace the text? first; an
// empty clipboard and a read the browser refuses change nothing but the status.
//
// The clipboard is replaced in the page (navigator.clipboard), so every case runs the
// same in every browser; one test reads the real clipboard in Chromium.

import { test, expect } from '@playwright/test';

const field = (page, label) => page.getByLabel(label, { exact: true });
const radio = (page, name) => page.getByRole('radio', { name });
const status = (page) => page.getByRole('status');
const pasteButton = (page) => page.getByRole('button', { name: 'Paste from clipboard' });
const againButton = (page) => page.getByRole('button', { name: 'Paste again' });
const undoButton = (page) => page.getByRole('button', { name: 'Undo paste' });
const question = (page) => page.getByRole('dialog', { name: 'Replace the text?' });

const SONG = '{title: Other song}\n{key: D}\n{x_notation: unknown}\n\n[D]la la';
const EMPTY = 'The clipboard is empty. Copy the song text first.';
const FAILED = 'The clipboard was not pasted. Tap again, or paste the text into the Text field.';

/**
 * Replaces the page's clipboard before the app starts: `text` is what readText gives,
 * 'refuse' makes it reject, 'missing' removes the API. setClipboard changes it later.
 */
async function fakeClipboard(page, initial) {
  await page.addInitScript((initial) => {
    window.fakeClipboard = initial;
    window.clipboardReads = 0;
    const clipboard = {
      readText: async () => {
        window.clipboardReads += 1;
        if (window.fakeClipboard === 'refuse') throw new DOMException('Read permission denied.', 'NotAllowedError');
        return window.fakeClipboard;
      },
    };
    Object.defineProperty(navigator, 'clipboard', { configurable: true, get: () => (window.fakeClipboard === 'missing' ? undefined : clipboard) });
  }, initial);
}

const setClipboard = (page, value) => page.evaluate((value) => { window.fakeClipboard = value; }, value);
const reads = (page) => page.evaluate(() => window.clipboardReads);

async function openNewForm(page) {
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  await page.getByRole('link', { name: 'Add song' }).click();
  await expect(page.getByRole('heading', { name: 'New song' })).toBeVisible();
}

// Rules (Paste from clipboard, Autofill): into the empty form, the clipboard text is
// the whole text and fills the form; the focus goes to Title. Undo paste puts the
// form back and gives the focus to Paste from clipboard.
test('Paste from clipboard fills the empty form', async ({ page }) => {
  await fakeClipboard(page, SONG);
  await openNewForm(page);
  await expect(pasteButton(page)).toBeVisible();
  expect(await reads(page)).toBe(0); // never read on its own
  await pasteButton(page).click();
  await expect(field(page, 'Text')).toHaveValue(SONG);
  await expect(field(page, 'Title')).toHaveValue('Other song');
  await expect(field(page, 'Key')).toHaveValue('D');
  await expect(radio(page, 'ChordPro')).toBeChecked();
  await expect(radio(page, 'Not sure — chords shown as written')).toBeChecked();
  await expect(status(page)).toHaveText('Text pasted. Filled in: Title, Key, Format, Notation.');
  await expect(field(page, 'Title')).toBeFocused();
  await expect(pasteButton(page)).toHaveCount(0);

  await undoButton(page).click();
  await expect(field(page, 'Text')).toHaveValue('');
  await expect(field(page, 'Title')).toHaveValue('');
  await expect(pasteButton(page)).toBeFocused();
});

// Rule (Paste from clipboard): the text is put in exactly as read, also one without a header.
test('the clipboard text is pasted as read', async ({ page }) => {
  const text = '  G        C\nAmazing grace  \r\n\n';
  await fakeClipboard(page, text);
  await openNewForm(page);
  await pasteButton(page).click();
  await expect(status(page)).toHaveText('Text pasted. Nothing to fill in.');
  // A text area gives its line breaks as \n.
  await expect(field(page, 'Text')).toHaveValue(text.replace(/\r\n/g, '\n'));
  await expect(radio(page, 'Chords over lyrics')).toBeChecked();
});

// Rules (Paste from clipboard, Start block): with text in the form, Paste again asks
// first; Cancel and Escape leave the form as it was and the focus on Paste again.
test('Paste again asks before it replaces the text', async ({ page }) => {
  await fakeClipboard(page, SONG);
  await openNewForm(page);
  await field(page, 'Text').fill('my own text');
  await field(page, 'Title').fill('Mine');
  await expect(status(page)).toHaveText('Song text in the form.');

  await againButton(page).click();
  await expect(question(page)).toBeVisible();
  await expect(question(page).getByText('The song text you have will be replaced by the pasted one.')).toBeVisible();
  await question(page).getByRole('button', { name: 'Cancel' }).click();
  await expect(question(page)).toBeHidden();
  await expect(againButton(page)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(question(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(question(page)).toBeHidden();
  await expect(page.getByRole('heading', { name: 'New song' })).toBeVisible(); // Escape did not cancel the form
  await expect(field(page, 'Text')).toHaveValue('my own text');
  expect(await reads(page)).toBe(0);

  // Replace: the text read in place of the text, autofill as into an empty field
  // (a typed Title kept), the focus on Title; Undo brings the text back.
  await againButton(page).click();
  await question(page).getByRole('button', { name: 'Replace' }).click();
  await expect(field(page, 'Text')).toHaveValue(SONG);
  await expect(field(page, 'Title')).toHaveValue('Mine');
  await expect(field(page, 'Key')).toHaveValue('D');
  await expect(status(page)).toHaveText('Text pasted. Filled in: Key, Format, Notation.');
  await expect(field(page, 'Title')).toBeFocused();
  await undoButton(page).click();
  await expect(field(page, 'Text')).toHaveValue('my own text');
  await expect(field(page, 'Key')).toHaveValue('');
  await expect(againButton(page)).toBeFocused();
});

// Rule (Paste from clipboard): an empty clipboard changes nothing; the status says so.
test('an empty clipboard pastes nothing', async ({ page }) => {
  await fakeClipboard(page, ' \n\n');
  await openNewForm(page);
  await pasteButton(page).click();
  await expect(status(page)).toHaveText(EMPTY);
  await expect(field(page, 'Text')).toHaveValue('');
  await expect(pasteButton(page)).toBeVisible();

  // Also after Replace, in the result line.
  await setClipboard(page, SONG);
  await pasteButton(page).click();
  await expect(field(page, 'Title')).toHaveValue('Other song');
  await setClipboard(page, '');
  await field(page, 'Title').fill('Typed'); // ends Undo paste: Paste again
  await againButton(page).click();
  await question(page).getByRole('button', { name: 'Replace' }).click();
  await expect(status(page)).toHaveText(EMPTY);
  await expect(field(page, 'Text')).toHaveValue(SONG);
  await expect(field(page, 'Title')).toHaveValue('Typed');
});

// Rule (Paste from clipboard): a refused read and a missing API change nothing; the
// status gives the calm message, and a second tap tries again.
for (const kind of ['refuse', 'missing']) {
  test(`a ${kind === 'refuse' ? 'refused read' : 'missing clipboard API'} pastes nothing`, async ({ page }) => {
    await fakeClipboard(page, kind);
    await openNewForm(page);
    await pasteButton(page).click();
    await expect(status(page)).toHaveText(FAILED);
    await expect(field(page, 'Text')).toHaveValue('');
    await expect(pasteButton(page)).toBeFocused();
    await setClipboard(page, SONG);
    await pasteButton(page).click();
    await expect(field(page, 'Title')).toHaveValue('Other song');
  });
}

// Rule (Start block): the messages do not block Save.
test('a clipboard message does not block Save', async ({ page }) => {
  await fakeClipboard(page, 'refuse');
  await openNewForm(page);
  await pasteButton(page).click();
  await expect(status(page)).toHaveText(FAILED);
  await field(page, 'Title').fill('By hand');
  await field(page, 'Text').fill('la la');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('heading', { name: 'By hand' })).toBeVisible();
});

// The real clipboard API in Chromium (permissions granted).
test('Paste from clipboard reads the real clipboard', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'clipboard permissions are granted in Chromium only');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await openNewForm(page);
  await page.evaluate((text) => navigator.clipboard.writeText(text), SONG);
  await pasteButton(page).click();
  await expect(field(page, 'Title')).toHaveValue('Other song');
});

// UX (Start block): the button on one line at the area's width, 44 px targets, no
// sideways scrolling at 320 px.
test('the paste buttons fit 320 px', async ({ page }) => {
  await fakeClipboard(page, SONG);
  await page.setViewportSize({ width: 320, height: 640 });
  await openNewForm(page);
  const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  const box = await pasteButton(page).boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
  expect(box.height).toBeLessThan(60); // one line
  expect(box.width).toBeGreaterThan(240);
  expect(await fits()).toBe(true);
  await field(page, 'Text').fill('la');
  const again = await againButton(page).boundingBox();
  expect(again.height).toBeGreaterThanOrEqual(44);
  expect(again.x + again.width).toBeLessThanOrEqual(320 - 16);
  expect(await fits()).toBe(true);
});
