// About screen (product spec settings.md, "About and feedback"; UX "About screen",
// M101): About Setlist is the last item of the More menu of both list screens and opens
// the screen at #/about as a new history entry; the back button, Escape and Back lead
// to the screen it was opened from; opened by its address, back shows the Songs screen.
// Send feedback is a mailto link with the subject, the version and the browser; Copy
// address copies the address and reads "Copied" for 2 s, and when the clipboard
// refuses, the failure message shows and the address is selected. The screen has no
// tab bar and no More button and never scrolls sideways at 320 px. (The version itself:
// offline.spec.js; the mailto text: tests/app/unit/feedback-mail.test.js.)

import { test, expect } from '@playwright/test';

const hash = (page) => page.evaluate(() => location.hash);
const entryIndex = (page) => page.evaluate(() => history.state?.index);
const heading = (page) => page.getByRole('heading', { name: 'Setlist', level: 1 });
const backButton = (page) => page.getByRole('button', { name: 'Back', exact: true });
const copyButton = (page) => page.locator('[data-action="copy-address"]');
const status = (page) => page.getByRole('status');

/** Replaces the page's clipboard before the app starts: written text stays in window.copied; `refuse` throws NotAllowedError. */
async function fakeClipboard(page, { refuse = false } = {}) {
  await page.addInitScript((refusing) => {
    window.copied = null;
    const clipboard = {
      writeText: async (text) => {
        if (refusing) throw new DOMException('Denied', 'NotAllowedError');
        window.copied = text;
      },
    };
    Object.defineProperty(navigator, 'clipboard', { configurable: true, get: () => clipboard });
  }, refuse);
}

// Opens About Setlist, the last item of the More menu of the shown list screen.
async function openAbout(page) {
  await page.getByRole('button', { name: 'More' }).click();
  await expect(page.getByRole('menuitem').last()).toHaveText('About Setlist');
  await page.getByRole('menuitem', { name: 'About Setlist' }).click();
  await expect(heading(page)).toBeVisible();
}

// Rules: About Setlist opens the screen as a new history entry from both list screens;
// the back button, Escape and Back lead to the screen it was opened from, its search
// text kept; no tab bar, no More button.
test('About Setlist in the More menu opens the About screen and closes back', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('searchbox', { name: 'Search songs' }).fill('a');
  const index = await entryIndex(page);
  const closers = [() => backButton(page).click(), () => page.keyboard.press('Escape'), () => page.goBack()];
  for (const close of closers) {
    await openAbout(page);
    expect(await hash(page)).toBe('#/about');
    expect(await entryIndex(page)).toBe(index + 1);
    await expect(page.locator('.tab-bar')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'More' })).toHaveCount(0);
    await close();
    await expect(page.getByRole('heading', { name: 'Songs', exact: true })).toBeVisible();
    expect(await entryIndex(page)).toBe(index);
    await expect(page.getByRole('searchbox', { name: 'Search songs' })).toHaveValue('a');
  }

  await page.getByRole('link', { name: 'Setlists' }).click();
  await expect(page.getByRole('heading', { name: 'Setlists', exact: true })).toBeVisible();
  await openAbout(page);
  await backButton(page).click();
  await expect(page.getByRole('heading', { name: 'Setlists', exact: true })).toBeVisible();
  expect(await hash(page)).toBe('#/setlists');
});

// Rule: opened by its address, the back button shows the Songs screen in its place.
test('opened by its address, the back button shows the Songs screen', async ({ page }) => {
  await page.goto('./#/about');
  await expect(heading(page)).toBeVisible();
  await page.reload();
  await expect(heading(page)).toBeVisible();
  await backButton(page).click();
  await expect(page.getByRole('heading', { name: 'Songs', exact: true })).toBeVisible();
  expect(await hash(page)).toBe('#/');
});

// Rules: the card, Send feedback as a mailto link (subject, version line, browser),
// the address, no Links section while no page exists, the note; no version line on the
// Songs screen any more; no sideways scroll at 320 px.
test('the screen shows Send feedback, the address and the note', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('./#/about');
  await expect(page.getByText('Your songs and setlists, ready for the stage.')).toBeVisible();
  const send = page.getByRole('link', { name: /Send feedback/ });
  await expect(send).toContainText('A problem, a question or an idea.');
  const href = new URL(await send.getAttribute('href'));
  const userAgent = await page.evaluate(() => navigator.userAgent);
  expect(href.protocol).toBe('mailto:');
  expect(href.pathname).toBe('feedback@example.com');
  expect(href.searchParams.get('subject')).toBe('Setlist feedback');
  expect(href.searchParams.get('body')).toBe(`\n\nSetlist unknown · ${userAgent}`); // the dev server has no worker, so no version
  await expect(page.getByText('feedback@example.com', { exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Links' })).toHaveCount(0);
  await expect(page.getByText('Free and open source under the MIT license.')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);

  await backButton(page).click();
  await expect(page.getByRole('heading', { name: 'Songs', exact: true })).toBeVisible();
  await expect(page.getByText(/^Version /)).toHaveCount(0);
});

// Rule: Copy address copies the address; the button reads "Copied" for 2 s at the same
// width and a screen reader hears it.
test('Copy address copies the address and reads Copied for 2 seconds', async ({ page }) => {
  await fakeClipboard(page);
  // The 2 s are run by the test; the clock is paused before the click (see ai-prompt.spec.js).
  const start = new Date('2026-01-01T12:00:00');
  await page.clock.install({ time: start });
  await page.goto('./#/about');
  await expect(heading(page)).toBeVisible();
  await page.clock.pauseAt(new Date(start.getTime() + 60_000));
  await expect(copyButton(page)).toHaveAccessibleName('Copy address');
  const before = await copyButton(page).boundingBox();
  await copyButton(page).click();
  await expect(copyButton(page)).toHaveAccessibleName('Copied');
  expect(await page.evaluate(() => window.copied)).toBe('feedback@example.com');
  await expect(status(page)).toHaveText('Copied');
  expect((await copyButton(page).boundingBox()).width).toBe(before.width);
  await page.clock.runFor(1900);
  await expect(copyButton(page)).toHaveAccessibleName('Copied');
  await page.clock.runFor(200);
  await expect(copyButton(page)).toHaveAccessibleName('Copy address');
  await expect(status(page)).toHaveText('');
});

// Rule: when the clipboard refuses, the failure message shows and the address is selected.
test('a refused copy shows the message and selects the address', async ({ page }) => {
  await fakeClipboard(page, { refuse: true });
  await page.goto('./#/about');
  await copyButton(page).click();
  await expect(status(page)).toHaveText('Could not copy. Select the address and copy it.');
  await expect(copyButton(page)).toHaveAccessibleName('Copy address');
  expect(await page.evaluate(() => window.getSelection()?.toString().trim())).toBe('feedback@example.com');
});
