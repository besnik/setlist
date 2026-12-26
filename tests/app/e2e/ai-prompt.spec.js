// The AI prompt in the New song form (product spec songs.md, "Bringing songs in
// (M011)": Start block, AI prompt; UX "Start block of the New song form", AI prompt
// window): the link in the paste area opens the window with the prompt; Copy to
// clipboard writes it and reads "Copied" for 2 s; Close closes it.
//
// The clipboard is replaced in the page (navigator.clipboard), so the flow runs the
// same in every browser; one test writes the real clipboard in Chromium.

import { test, expect } from '@playwright/test';
import { AI_PROMPT } from '../../../app/src/domain/ai-prompt.js';

const field = (page, label) => page.getByLabel(label, { exact: true });
const link = (page) => page.getByRole('button', { name: 'No ChordPro yet? Use the AI prompt' });
const promptWindow = (page) => page.getByRole('dialog', { name: 'AI prompt' });
const copyButton = (page) => promptWindow(page).locator('[data-action="copy-ai-prompt"]');
const prompt = (page) => promptWindow(page).getByRole('textbox', { name: 'Prompt' });
const windowStatus = (page) => promptWindow(page).getByRole('status');

/** Replaces the page's clipboard before the app starts: what is written stays in window.copied. */
async function fakeClipboard(page) {
  await page.addInitScript(() => {
    window.copied = null;
    const clipboard = { writeText: async (text) => { window.copied = text; } };
    Object.defineProperty(navigator, 'clipboard', { configurable: true, get: () => clipboard });
  });
}

const copied = (page) => page.evaluate(() => window.copied);

async function openNewForm(page) {
  await page.goto('./');
  await expect(page.getByText('11 songs')).toBeVisible();
  await page.getByRole('link', { name: 'Add song' }).click();
  await expect(page.getByRole('heading', { name: 'New song' })).toBeVisible();
}

// Rules (AI prompt): the window — title, instruction, the prompt read-only, Close with
// the focus; the prompt is the contract's text. The link is only in the paste area.
// Copy to clipboard writes the prompt; the button reads "Copied" for 2 s at the same
// width, a screen reader hears it; the window stays open.
test('the link opens the AI prompt window', async ({ page }) => {
  await fakeClipboard(page);
  // The 2 s are run by the test, not waited for. An installed clock keeps running in
  // real time, so it is paused before the click: otherwise a slow browser (WebKit with
  // 4 workers) adds real time between the click and runFor and ends the 2 s early.
  const start = new Date('2026-01-01T12:00:00');
  await page.clock.install({ time: start });
  await openNewForm(page);
  await link(page).click();
  await page.clock.pauseAt(new Date(start.getTime() + 60_000));
  await expect(promptWindow(page)).toBeVisible();
  await expect(promptWindow(page)).toContainText('Copy this prompt into an AI chat together with a photo, a PDF or the text of a song. Then copy the AI\'s answer and tap Paste from clipboard.');
  await expect(prompt(page)).toHaveValue(AI_PROMPT);
  await expect(prompt(page)).not.toBeEditable();
  await expect(promptWindow(page).getByRole('button', { name: 'Close' })).toBeFocused();
  await expect(copyButton(page)).toHaveAccessibleName('Copy to clipboard');

  await test.step('Copy to clipboard copies the prompt and reads Copied for 2 seconds', async () => {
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

  await promptWindow(page).getByRole('button', { name: 'Close' }).click();
  await expect(promptWindow(page)).toBeHidden();
  await expect(link(page)).toBeFocused();

  await field(page, 'Text').fill('la');
  await expect(link(page)).toHaveCount(0); // the result line has no link
});

// The real clipboard API in Chromium (permissions granted).
test('Copy to clipboard writes the real clipboard', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'clipboard permissions are granted in Chromium only');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await openNewForm(page);
  await link(page).click();
  await copyButton(page).click();
  await expect(copyButton(page)).toHaveAccessibleName('Copied');
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied.replaceAll('\r\n', '\n')).toBe(AI_PROMPT); // the clipboard of Windows holds CRLF line ends
});
