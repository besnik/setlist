// The AI prompt in the New song form (product spec songs.md, "Bringing songs in
// (M11)": Start block, AI prompt; UX "Start block of the New song form", AI prompt
// window): the link in the paste area opens the window with the prompt; Copy to
// clipboard writes it and reads "Copied" for 2 s; a failed copy selects the prompt;
// Close, Escape, a tap outside and Back close the window and the form stays.
//
// The clipboard is replaced in the page (navigator.clipboard), so every case runs the
// same in every browser; one test writes the real clipboard in Chromium.

import { test, expect } from '@playwright/test';
import { AI_PROMPT } from '../../../app/src/domain/ai-prompt.js';

const field = (page, label) => page.getByLabel(label, { exact: true });
const link = (page) => page.getByRole('button', { name: 'No ChordPro yet? Use the AI prompt' });
const promptWindow = (page) => page.getByRole('dialog', { name: 'AI prompt' });
const copyButton = (page) => promptWindow(page).locator('[data-action="copy-ai-prompt"]');
const prompt = (page) => promptWindow(page).getByRole('textbox', { name: 'Prompt' });
const windowStatus = (page) => promptWindow(page).getByRole('status');
const FAILED = 'Could not copy. Select the prompt and copy it by hand.';

/**
 * Replaces the page's clipboard before the app starts: 'ok' keeps what is written in
 * window.copied, 'refuse' makes writeText reject, 'missing' removes the API.
 */
async function fakeClipboard(page, kind) {
  await page.addInitScript((kind) => {
    window.copied = null;
    const clipboard = {
      writeText: async (text) => {
        if (kind === 'refuse') throw new DOMException('Write permission denied.', 'NotAllowedError');
        window.copied = text;
      },
    };
    Object.defineProperty(navigator, 'clipboard', { configurable: true, get: () => (kind === 'missing' ? undefined : clipboard) });
  }, kind);
}

const copied = (page) => page.evaluate(() => window.copied);

async function openNewForm(page) {
  await page.goto('./');
  await expect(page.getByText('7 songs')).toBeVisible();
  await page.getByRole('link', { name: 'Add song' }).click();
  await expect(page.getByRole('heading', { name: 'New song' })).toBeVisible();
}

// Rules (AI prompt): the window — title, instruction, the prompt read-only, Close with
// the focus; the prompt is the contract's text. The link is only in the paste area.
test('the link opens the AI prompt window', async ({ page }) => {
  await fakeClipboard(page, 'ok');
  await openNewForm(page);
  await link(page).click();
  await expect(promptWindow(page)).toBeVisible();
  await expect(promptWindow(page)).toContainText('Copy this prompt into an AI chat together with a photo, a PDF or the text of a song. Then copy the AI\'s answer and tap Paste from clipboard.');
  await expect(prompt(page)).toHaveValue(AI_PROMPT);
  await expect(prompt(page)).not.toBeEditable();
  await expect(promptWindow(page).getByRole('button', { name: 'Close' })).toBeFocused();
  await expect(copyButton(page)).toHaveAccessibleName('Copy to clipboard');
  await promptWindow(page).getByRole('button', { name: 'Close' }).click();
  await expect(promptWindow(page)).toBeHidden();
  await expect(link(page)).toBeFocused();

  await field(page, 'Text').fill('la');
  await expect(link(page)).toHaveCount(0); // the result line has no link
});

// Rule (AI prompt): Copy to clipboard writes the prompt; the button reads "Copied" for
// 2 s at the same width, a screen reader hears it; the window stays open.
test('Copy to clipboard copies the prompt and reads Copied for 2 seconds', async ({ page }) => {
  await fakeClipboard(page, 'ok');
  await page.clock.install(); // the 2 s are run by the test, not waited for
  await openNewForm(page);
  await link(page).click();
  const before = await copyButton(page).boundingBox();
  await copyButton(page).click();
  await expect(copyButton(page)).toHaveAccessibleName('Copied');
  expect(await copied(page)).toBe(AI_PROMPT);
  await expect(windowStatus(page)).toHaveText('Copied');
  expect((await copyButton(page).boundingBox()).width).toBe(before.width);
  await expect(promptWindow(page)).toBeVisible();
  await page.clock.runFor(1900);
  await expect(copyButton(page)).toHaveAccessibleName('Copied');
  await page.clock.runFor(200);
  await expect(copyButton(page)).toHaveAccessibleName('Copy to clipboard');
  await expect(windowStatus(page)).toHaveText('');
});

// Rule (AI prompt): a failed copy shows the message under the box and selects the whole prompt.
for (const kind of ['refuse', 'missing']) {
  test(`a ${kind === 'refuse' ? 'refused' : 'missing'} clipboard selects the prompt`, async ({ page }) => {
    await fakeClipboard(page, kind);
    await openNewForm(page);
    await link(page).click();
    await copyButton(page).click();
    await expect(windowStatus(page)).toHaveText(FAILED);
    await expect(windowStatus(page)).toBeVisible();
    await expect(copyButton(page)).toHaveAccessibleName('Copy to clipboard');
    await expect(prompt(page)).toBeFocused();
    const selected = await prompt(page).evaluate((box) => box.value.slice(box.selectionStart, box.selectionEnd));
    expect(selected).toBe(AI_PROMPT);
    // Opened again, the window starts without the message.
    await page.keyboard.press('Escape');
    await link(page).click();
    await expect(windowStatus(page)).toHaveText('');
  });
}

// Rule (AI prompt): Escape and a tap outside close the window; the form stays and the
// focus returns to the link.
test('Escape and a tap outside close the window', async ({ page }) => {
  await fakeClipboard(page, 'ok');
  await openNewForm(page);
  await field(page, 'Title').fill('Typed');
  for (const close of [(p) => p.keyboard.press('Escape'), (p) => p.mouse.click(5, 5)]) {
    await link(page).click();
    await expect(promptWindow(page)).toBeVisible();
    await close(page);
    await expect(promptWindow(page)).toBeHidden();
    await expect(link(page)).toBeFocused();
    await expect(page.getByRole('heading', { name: 'New song' })).toBeVisible();
    await expect(field(page, 'Title')).toHaveValue('Typed');
  }
});

// Rule (AI prompt): Back closes the window; with typed fields the form asks Discard
// changes? and Keep editing keeps it as it was.
test('Back closes the window and the form stays', async ({ page }) => {
  await fakeClipboard(page, 'ok');
  await openNewForm(page);
  await field(page, 'Title').fill('Typed');
  await link(page).click();
  await expect(promptWindow(page)).toBeVisible();
  await page.goBack();
  await expect(promptWindow(page)).toBeHidden();
  const question = page.getByRole('dialog', { name: 'Discard changes?' });
  await expect(question).toBeVisible();
  await question.getByRole('button', { name: 'Keep editing' }).click();
  await expect(page.getByRole('heading', { name: 'New song' })).toBeVisible();
  await expect(field(page, 'Title')).toHaveValue('Typed');
});

// The real clipboard API in Chromium (permissions granted).
test('Copy to clipboard writes the real clipboard', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'clipboard permissions are granted in Chromium only');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await openNewForm(page);
  await link(page).click();
  await copyButton(page).click();
  await expect(copyButton(page)).toHaveAccessibleName('Copied');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(AI_PROMPT);
});

// UX (AI prompt window): at 320 px the link and the buttons are 44 px targets, the
// buttons fit one row, the prompt wraps (no sideways scrolling) and scrolls inside.
test('the AI prompt fits 320 px', async ({ page }) => {
  await fakeClipboard(page, 'ok');
  await page.setViewportSize({ width: 320, height: 640 });
  await openNewForm(page);
  const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  expect((await link(page).boundingBox()).height).toBeGreaterThanOrEqual(44);
  expect(await fits()).toBe(true);
  await link(page).click();
  const close = await promptWindow(page).getByRole('button', { name: 'Close' }).boundingBox();
  const copy = await copyButton(page).boundingBox();
  expect(close.height).toBeGreaterThanOrEqual(44);
  expect(copy.height).toBeGreaterThanOrEqual(44);
  expect(copy.y).toBe(close.y); // one row
  expect(copy.x + copy.width).toBeLessThanOrEqual(320);
  const box = await prompt(page).evaluate((element) => ({
    sideways: element.scrollWidth > element.clientWidth,
    scrolls: element.scrollHeight > element.clientHeight,
  }));
  expect(box).toEqual({ sideways: false, scrolls: true });
  expect(await fits()).toBe(true);
});
