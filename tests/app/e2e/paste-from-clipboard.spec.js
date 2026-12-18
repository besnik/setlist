// Paste from clipboard in the New song form (product spec songs.md, "Bringing songs in
// (M011)": Start block, Paste from clipboard, Undo paste; UX "Start block of the New
// song form"): the button reads the clipboard on the tap and pastes its text as the
// whole text, so the form fills itself; Paste again asks Replace the text? first. The
// messages of an empty or refused clipboard are in tests/app/unit/start-block.test.js.
//
// The clipboard is replaced in the page (navigator.clipboard), so the flow runs the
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

/** Replaces the page's clipboard before the app starts: `initial` is what readText gives. */
async function fakeClipboard(page, initial) {
  await page.addInitScript((initial) => {
    window.fakeClipboard = initial;
    window.clipboardReads = 0;
    const clipboard = {
      readText: async () => {
        window.clipboardReads += 1;
        return window.fakeClipboard;
      },
    };
    Object.defineProperty(navigator, 'clipboard', { configurable: true, get: () => clipboard });
  }, initial);
}

const reads = (page) => page.evaluate(() => window.clipboardReads);

async function openNewForm(page) {
  await page.goto('./');
  await expect(page.getByText('11 songs')).toBeVisible();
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

  await test.step('Paste again asks before it replaces the text', async () => {
    const readsBefore = await reads(page);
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
    expect(await reads(page)).toBe(readsBefore); // a cancelled question reads nothing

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
