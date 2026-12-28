// About screen (product spec settings.md, "About and feedback"; UX "About screen",
// M101): About Setlist is the last item of the More menu of both list screens and opens
// the screen at #/about as a new history entry; the back button, Escape and Back lead
// to the screen it was opened from; opened by its address, back shows the Songs screen.
// The address is a mailto link with the subject, the version and the browser; Copy
// address copies the address and reads "Copied" for 2 s, and when the clipboard
// refuses, the failure message shows and the address is selected. The Links section
// shows the source code. The screen has no tab bar and no More button and never
// scrolls sideways at 320 px. (The version itself:
// offline.spec.js; the mailto text: tests/app/unit/feedback-mail.test.js.)

import { test, expect } from '@playwright/test';

const hash = (page) => page.evaluate(() => location.hash);
const entryIndex = (page) => page.evaluate(() => history.state?.index);
// Exact: the guide's own heading "Setlist user guide" must not count as the About screen.
const heading = (page) => page.getByRole('heading', { name: 'Play Setlist', level: 1, exact: true });
const backButton = (page) => page.getByRole('button', { name: 'Back', exact: true });
const copyButton = (page) => page.locator('[data-action="copy-address"]');
const status = (page) => page.getByRole('status');

/** Replaces the page's clipboard before the app starts: written text stays in window.copied; with window.refuseCopy it throws NotAllowedError. */
async function fakeClipboard(page) {
  await page.addInitScript(() => {
    window.copied = null;
    const clipboard = {
      writeText: async (text) => {
        if (window.refuseCopy) throw new DOMException('Denied', 'NotAllowedError');
        window.copied = text;
      },
    };
    Object.defineProperty(navigator, 'clipboard', { configurable: true, get: () => clipboard });
  });
}

// Opens About Setlist, the last item of the More menu of the shown list screen.
async function openAbout(page) {
  await page.getByRole('button', { name: 'More' }).click();
  await expect(page.getByRole('menuitem').last()).toHaveText('About Setlist');
  await page.getByRole('menuitem', { name: 'About Setlist' }).click();
  await expect(heading(page)).toBeVisible();
}

// Rules: About Setlist opens the screen as a new history entry from the three tab screens;
// the back button, Escape and Back lead to the screen it was opened from, its search
// text kept; no tab bar, no More button; the screen's content (last step).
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

  await page.getByRole('link', { name: 'Band' }).click();
  await expect(page.getByRole('heading', { name: 'Band', exact: true })).toBeVisible();
  await openAbout(page);
  await backButton(page).click();
  await expect(page.getByRole('heading', { name: 'Band', exact: true })).toBeVisible();
  expect(await hash(page)).toBe('#/band');

  await test.step('opened by its address (and reloaded), the back button shows the Songs screen', async () => {
    const opened = await page.context().newPage(); // a new tab: no screen of the app before it
    await opened.goto('./#/about');
    await opened.reload();
    await expect(heading(opened)).toBeVisible();
    await backButton(opened).click();
    await expect(opened.getByRole('heading', { name: 'Songs', exact: true })).toBeVisible();
    expect(await hash(opened)).toBe('#/');
    await expect(opened.getByText(/^Version /)).toHaveCount(0); // the dev server has no worker, so no version line on the Songs screen either
  });

  // The card, the address as a mailto link (subject, version line, browser), the Links
  // section with the homepage and no source code, the note; no sideways scroll at 320 px.
  await test.step('the screen shows the address, the links and the note', async () => {
    const narrow = await page.context().newPage();
    await narrow.setViewportSize({ width: 320, height: 640 });
    await narrow.goto('./#/about');
    await expect(narrow.getByText('Your songs and setlists, ready for the stage.')).toBeVisible();
    await expect(narrow.getByText('Made by Slavomir Hudak · Halite Studios')).toBeVisible();
    await expect(narrow.getByText('A problem, a question or an idea:')).toBeVisible();
    const href = new URL(await narrow.getByRole('link', { name: 'contact@halitestudios.dev' }).getAttribute('href'));
    const userAgent = await narrow.evaluate(() => navigator.userAgent);
    expect(href.protocol).toBe('mailto:');
    expect(href.pathname).toBe('contact@halitestudios.dev');
    expect(href.searchParams.get('subject')).toBe('Setlist feedback');
    expect(href.searchParams.get('body')).toBe(`\n\nSetlist unknown · ${userAgent}`); // the dev server has no worker, so no version
    const homepage = narrow.getByRole('link', { name: /Homepage/ });
    await expect(homepage).toHaveAttribute('href', 'https://halitestudios.dev/playsetlist/');
    await expect(homepage).toHaveAttribute('target', '_blank');
    await expect(narrow.getByRole('link', { name: /Source code/ })).toHaveCount(0);
    await expect(narrow.getByText('Free and open source under the MIT license.')).toBeVisible();
    expect(await narrow.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });
});

// Rules (M211): the User guide card opens the guide in the same window (no new tab, no
// target); the browser's Back returns to the About screen.
test('the User guide card opens the guide in the same window and Back returns to About', async ({ page }) => {
  await page.goto('./#/about');
  const row = page.getByRole('link', { name: 'User guide' });
  await expect(row).toBeVisible();
  await expect(row).not.toHaveAttribute('target', /.*/);
  const pagesBefore = page.context().pages().length;
  await row.click();
  await expect(page.getByRole('heading', { name: 'Play Setlist user guide', level: 1 })).toBeVisible();
  expect(page.context().pages().length).toBe(pagesBefore);
  await page.goBack();
  await expect(heading(page)).toBeVisible();
  expect(await hash(page)).toBe('#/about');
});

// Rules (M213, T-199): the Terms and privacy row opens the page in the same window; the
// browser's Back and the page's Back link both return to the About screen.
test('the Terms and privacy row opens the page in the same window', async ({ page }) => {
  await page.goto('./#/about');
  const row = page.getByRole('link', { name: 'Terms and privacy' });
  await expect(row).toBeVisible();
  await expect(row).not.toHaveAttribute('target', /.*/);
  const pagesBefore = page.context().pages().length;
  await row.click();
  await expect(page.getByRole('heading', { name: 'Terms and privacy', level: 1 })).toBeVisible();
  expect(page.context().pages().length).toBe(pagesBefore);
  await page.goBack();
  await expect(page).toHaveURL(/#\/about$/);
  await expect(heading(page)).toBeVisible();
  await row.click();
  await page.getByRole('link', { name: 'Back', exact: true }).click();
  await expect(page).toHaveURL(/#\/about$/);
  await expect(heading(page)).toBeVisible();

  // Rules (user-guide.md, Languages, T-274): the switch opens the page in another language
  // and does not count for Back, however the page was opened.
  const switchTo = async (/** @type {string} */ language, /** @type {string} */ title) => {
    await page.locator('.guide-languages summary').click();
    await page.getByRole('link', { name: language }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
  };
  await test.step('after two changes of the language Back returns to the About screen', async () => {
    await page.setViewportSize({ width: 320, height: 640 });
    await row.click();
    await switchTo('Slovenčina', 'Podmienky a súkromie');
    await expect(page).toHaveURL(/\/terms\/sk$/);
    await switchTo('Čeština', 'Podmínky a soukromí');
    await page.locator('.guide-languages summary').click();
    await expect(page.getByRole('link', { name: 'English' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('link', { name: 'English' })).toBeHidden();
    await page.locator('.guide-languages summary').click();
    await page.getByRole('heading', { level: 1 }).click({ position: { x: 5, y: 5 } }); // left of the open list
    await expect(page.getByRole('link', { name: 'English' })).toBeHidden();
    await page.getByRole('link', { name: 'Zpět', exact: true }).click();
    await expect(page).toHaveURL(/#\/about$/);
    await expect(heading(page)).toBeVisible();
  });
  await test.step('opened from a search engine, Back opens the app also after a change', async () => {
    await page.goto('terms/', { referer: 'https://www.example.com/' });
    await switchTo('Slovenčina', 'Podmienky a súkromie');
    await page.getByRole('link', { name: 'Späť', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Songs' })).toBeVisible();
  });
});

// Rules (user-guide.md and terms-and-privacy.md, T-199): Back goes back in the history
// when the page was opened from the app or from the studio website (the landing page);
// opened from anywhere else, it opens the app's start screen.
for (const path of ['guide/', 'terms/']) {
  test(`Back of ${path} returns to where the page was opened from`, async ({ page }) => {
    await page.goto('./#/about');
    await expect(heading(page)).toBeVisible();
    await page.goto(path, { referer: 'https://halitestudios.dev/playsetlist/' });
    await page.getByRole('link', { name: 'Back', exact: true }).click();
    // The address is awaited with a retrying assertion: Back is history.back(), and a
    // one-shot read of location.hash could run on the guide page itself before the
    // navigation (flaky on WebKit: the hash read "", or the context was destroyed).
    await expect(page).toHaveURL(/#\/about$/);
    await expect(heading(page)).toBeVisible();

    await page.goto(path, { referer: 'https://www.example.com/' });
    await page.getByRole('link', { name: 'Back', exact: true }).click();
    await expect(page).not.toHaveURL(/\/(guide|terms)\//);
    await expect(page.getByRole('heading', { name: 'Songs' })).toBeVisible();
  });
}

// Rules: Copy address copies the address; the button reads "Copied" for 2 s at the same
// width and a screen reader hears it. When the clipboard refuses, the failure message
// shows and the address is selected.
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
  expect(await page.evaluate(() => window.copied)).toBe('contact@halitestudios.dev');
  await expect(status(page)).toHaveText('Copied');
  expect((await copyButton(page).boundingBox()).width).toBe(before.width);
  await page.clock.runFor(1900);
  await expect(copyButton(page)).toHaveAccessibleName('Copied');
  await page.clock.runFor(200);
  await expect(copyButton(page)).toHaveAccessibleName('Copy address');
  await expect(status(page)).toHaveText('');

  await test.step('when the clipboard refuses, the message shows and the address is selected', async () => {
    await page.evaluate(() => { window.refuseCopy = true; });
    await copyButton(page).click();
    await expect(status(page)).toHaveText('Could not copy. Select the address and copy it.');
    await expect(copyButton(page)).toHaveAccessibleName('Copy address');
    expect(await page.evaluate(() => window.getSelection()?.toString().trim())).toBe('contact@halitestudios.dev');
  });
});
