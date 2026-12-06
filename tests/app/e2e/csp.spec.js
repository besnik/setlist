// Content Security Policy (product spec songs.md, "Manage songs (M5)", Security;
// ARCHITECTURE.md, "Security"): the policy in index.html lets the app work as before —
// every screen, the fonts, the service worker and the manifest — and stops a script
// that an attack would put into the page.

import { test, expect } from '@playwright/test';

const POLICY = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self'; "
  + 'frame-src https://www.youtube-nocookie.com; '
  + "object-src 'none'; base-uri 'none'; form-action 'none'";

/** Collects the page's CSP violations (`directive blocked-uri`) from its first moment on. */
async function violationsOf(page) {
  await page.addInitScript(() => {
    window.cspViolations = [];
    document.addEventListener('securitypolicyviolation', (event) => {
      window.cspViolations.push(`${event.effectiveDirective} ${event.blockedURI}`);
    });
  });
  return () => page.evaluate(() => window.cspViolations);
}

// The policy is in the page, before the module script it governs.
test('the page carries the policy before its script', async ({ page }) => {
  await page.goto('./');
  const meta = page.locator('meta[http-equiv="Content-Security-Policy"]');
  await expect(meta).toHaveAttribute('content', POLICY);
  const order = await page.evaluate(() => [...document.head.children]
    .map((element) => (element.matches('meta[http-equiv="Content-Security-Policy"]') ? 'policy' : element.localName))
    .filter((name) => ['policy', 'script', 'link'].includes(name)));
  expect(order[0], 'the policy comes before every stylesheet and script').toBe('policy');
});

// Every screen in normal use: no violation, no page error, fonts loaded.
test('using every screen causes no violation', async ({ page }) => {
  const violations = await violationsOf(page);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto('./');
  await page.getByRole('searchbox', { name: 'Search songs' }).fill('rising');
  await page.locator('.song-row').first().click();
  await expect(page.locator('.song-sheet')).toBeVisible();
  await page.getByRole('button', { name: 'Larger text' }).click();
  await page.getByRole('button', { name: 'Close' }).click();
  await expect(page.getByRole('heading', { name: 'Songs' })).toBeVisible();
  // The Songs screen's More menu: Back up everything downloads the file (a blob: link;
  // the share menu is turned off, as WebKit in CI emulates an iPhone).
  await page.evaluate(() => {
    delete Navigator.prototype.share;
    delete Navigator.prototype.canShare;
  });
  const downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: 'More' }).click();
  await page.getByRole('menuitem', { name: 'Back up everything' }).click();
  await downloading;
  // The Setlists screen and its More menu.
  await page.getByRole('link', { name: 'Setlists' }).click();
  // Export setlists…: its screen, one setlist checked, the file downloaded, the Setlists screen again.
  await page.getByRole('button', { name: 'More' }).click();
  await page.getByRole('menuitem', { name: 'Export setlists…' }).click();
  await page.locator('.checkbox-row').first().click();
  const exporting = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export', exact: true }).click();
  await exporting;
  await expect(page.getByRole('heading', { name: 'Setlists' })).toBeVisible();
  // Import file…: a chosen file is read and saved, and the result message shows.
  const choosing = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'More' }).click();
  await page.getByRole('menuitem', { name: 'Import file…' }).click();
  const times = { createdAt: '2026-11-01T08:00:00.000Z', updatedAt: '2026-11-01T08:00:00.000Z' };
  const file = { app: 'setlist', fileVersion: 1, songs: [{ id: 'csp-song', title: 'From a file', artist: '', key: '', text: 'la', ...times }], setlists: [] };
  await (await choosing).setFiles({ name: 'songs.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(file)) });
  await page.getByRole('dialog', { name: 'Import done' }).getByRole('button', { name: 'Close' }).click();
  // The same song with other words: the conflict question (stacked buttons), Keep both.
  const again = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'More' }).click();
  await page.getByRole('menuitem', { name: 'Import file…' }).click();
  file.songs[0].text = 'other words';
  await (await again).setFiles({ name: 'songs.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(file)) });
  await page.getByRole('dialog', { name: 'Some songs differ from yours' }).getByRole('button', { name: 'Keep both' }).click();
  await page.getByRole('dialog', { name: 'Import done' }).getByRole('button', { name: 'Close' }).click();
  // A setlist (the key chips and positions), and Export setlist from its More menu.
  await page.locator('.setlist-row').first().click();
  await expect(page.locator('.song-row__position').first()).toBeVisible();
  const setlistFile = page.waitForEvent('download');
  await page.getByRole('button', { name: 'More' }).click();
  await page.getByRole('menuitem', { name: 'Export setlist' }).click();
  await setlistFile;
  // Play mode of a setlist, started from its first row: the play bar, a move and close.
  await page.locator('.song-row').first().click();
  await expect(page.locator('.song-sheet')).toBeVisible();
  await page.getByRole('button', { name: 'Next song' }).click();
  await expect(page.locator('.play-bar__count')).toHaveText('2 / 4');
  await page.getByRole('button', { name: 'Close' }).click();
  await expect(page.getByRole('heading', { name: 'Sample setlist' })).toBeVisible();
  // A ChordPro song sets its sizes in a style attribute.
  await page.goto('./#/song/sample-a-od-presova');
  await expect(page.locator('.chordpro-sheet')).toBeVisible();
  // Export song from the Song view's More menu.
  const songFile = page.waitForEvent('download');
  await page.getByRole('button', { name: 'More' }).click();
  await page.getByRole('menuitem', { name: 'Export song' }).click();
  await songFile;
  // The song form: a help dialog, a problem in a field, then a saved song.
  await page.goto('./#/new');
  await page.getByRole('button', { name: 'Help: Format' }).click();
  await page.getByRole('dialog', { name: 'Format' }).getByRole('button', { name: 'Close' }).click();
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Enter a title.')).toBeVisible();
  await page.getByLabel('Title', { exact: true }).fill('New');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('heading', { name: 'New' })).toBeVisible();

  const fonts = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].filter((font) => font.status === 'loaded').map((font) => font.family);
  });
  expect(fonts).toEqual(expect.arrayContaining(['Bricolage Grotesque', 'DM Sans', 'JetBrains Mono']));
  expect(await violations()).toEqual([]);
  expect(errors).toEqual([]);
});

// The service worker (turned on by ?sw on the dev server) installs and controls the page.
test('the service worker still installs', async ({ page }) => {
  const violations = await violationsOf(page);
  await page.goto('./?sw');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  expect(await page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  await expect(page.locator('.version-line')).toHaveText(/^Version /);
  expect(await violations()).toEqual([]);
});

// The browser reads the manifest under the policy (manifest-src falls back to 'self').
test('the browser still reads the manifest', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'reads the manifest through the Chrome DevTools Protocol');
  const violations = await violationsOf(page);
  await page.goto('./');
  const cdp = await page.context().newCDPSession(page);
  const { errors, data } = await cdp.send('Page.getAppManifest');
  expect(errors).toEqual([]);
  expect(JSON.parse(data).name).toBe('Setlist');
  expect(await violations()).toEqual([]);
});

// A song's video (songs.md, Video; ADR P-0011): the player's frame from
// youtube-nocookie.com is allowed (answered by a stub here, nothing leaves the machine);
// a frame from any other site is blocked.
test('the video player loads, other frames are blocked', async ({ page }) => {
  const violations = await violationsOf(page);
  await page.route(/^https:\/\/(www\.youtube-nocookie\.com|example\.com)\//, (route) => route.fulfill({ contentType: 'text/html', body: '<p>stub</p>' }));
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Songs' })).toBeVisible();
  await page.evaluate(() => new Promise((resolve, reject) => {
    const open = indexedDB.open('setlist');
    open.onsuccess = () => {
      const transaction = open.result.transaction('songs', 'readwrite');
      const songs = transaction.objectStore('songs');
      const read = songs.get('sample-amazing-grace');
      read.onsuccess = () => songs.put({ ...read.result, video: 'https://youtu.be/dQw4w9WgXcQ' });
      transaction.oncomplete = () => { open.result.close(); resolve(); };
      transaction.onabort = () => reject(transaction.error);
    };
  }));
  await page.goto('./#/song/sample-amazing-grace');
  await page.getByRole('button', { name: 'Play video: Amazing Grace' }).click();
  await expect(page.frameLocator('.video-block__player').getByText('stub')).toBeVisible();
  expect(await violations()).toEqual([]);

  await page.evaluate(() => {
    const frame = document.createElement('iframe');
    frame.src = 'https://example.com/frame';
    document.body.append(frame);
  });
  // The browser reports only the origin of a blocked address from another site.
  await expect.poll(violations).toEqual([expect.stringMatching(/^frame-src https:\/\/example\.com/)]);
});

// What an attack would put into the page does not run: an inline script, an inline
// event handler, a javascript: address and a script from another site. (Playwright's
// own evaluate runs outside the policy, which is what lets the test insert them.)
test('an injected script does not run', async ({ page }) => {
  const violations = await violationsOf(page);
  const dialogs = [];
  page.on('dialog', async (dialog) => {
    dialogs.push(dialog.message());
    await dialog.dismiss();
  });
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Songs' })).toBeVisible();

  await page.evaluate(() => {
    const box = document.createElement('div');
    box.innerHTML = '<img src="x" onerror="window.ran = \'handler\'">'
      + '<a id="attack-link" href="javascript:window.ran=\'link\'">x</a>';
    document.body.prepend(box); // at the top: the tab bar covers the bottom of the window
    const inline = document.createElement('script');
    inline.textContent = "window.ran = 'inline'";
    document.body.append(inline);
    const remote = document.createElement('script');
    remote.src = 'https://example.com/attack.js';
    document.body.append(remote);
  });
  await page.locator('#attack-link').click();

  // The handler, the inline script, the javascript: address and the other site, each
  // reported under script-src (script-src-attr / -elem where the browser splits it).
  await expect.poll(async () => (await violations()).length).toBeGreaterThanOrEqual(4);
  const reported = await violations();
  expect(reported.every((line) => line.startsWith('script-src')), reported.join('\n')).toBe(true);
  expect(reported).toEqual(expect.arrayContaining([expect.stringMatching(/ inline$/), expect.stringMatching(/ https:\/\/example\.com\//)]));
  expect(await page.evaluate(() => window.ran)).toBeUndefined();
  expect(dialogs).toEqual([]);
});
