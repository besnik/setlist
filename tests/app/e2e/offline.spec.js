// Offline and updates (product spec install-offline.md, "Offline" and "Updates"),
// in Chromium. Each test runs its own small server for app/, because the browser's
// check for a new app/sw.js bypasses Playwright's request routing: the server can
// publish a new version (app/sw.js with another VERSION), fail a file, or stop.
// The worker is turned on for localhost with '?sw' (src/data/app-version.js).

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { extname } from 'node:path';
import { test as base, expect } from '@playwright/test';

const APP = new URL('../../../app/', import.meta.url);
const WORKER = readFileSync(new URL('sw.js', APP), 'utf8');
const VERSION = /const VERSION = '([^']+)'/.exec(WORKER)[1];
const GUIDE = 'guide/index.html';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };

/** A server for app/ at the root of its address, like the dev server, whose published version and failures the test controls. */
async function startServer() {
  const server = {
    version: VERSION,
    failing: new Set(),
    http: createServer(async (req, res) => {
      let path = new URL(req.url, 'http://localhost').pathname.slice(1);
      if (path === '' || path.endsWith('/')) path += 'index.html';
      try {
        if (server.failing.has(path)) throw new Error('failing on purpose');
        let body = path === 'sw.js'
          ? WORKER.replace(`'${VERSION}'`, `'${server.version}'`)
          : await readFile(new URL(path, APP));
        // A new version has a new text of the guide too.
        if (path === GUIDE && server.version !== VERSION) body = String(body).replace('</h1>', ` ${server.version}</h1>`);
        res.writeHead(200, { 'Content-Type': TYPES[extname(path)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
        res.end(body);
      } catch {
        res.writeHead(404).end();
      }
    }),
  };
  await new Promise((resolve) => server.http.listen(0, 'localhost', resolve));
  server.origin = `http://localhost:${server.http.address().port}`;
  server.start = `${server.origin}/?sw`;
  server.stop = () => new Promise((resolve) => server.http.close(resolve));
  return server;
}

const test = base.extend({
  server: async ({}, use) => {
    const server = await startServer();
    await use(server);
    server.http.closeAllConnections();
    await server.stop();
  },
});

test.skip(({ browserName }) => browserName !== 'chromium', 'offline and updates are tested in Chromium only');

/** Opens the app the first time and waits until the worker is active and controls the page. */
async function firstVisit(page, server) {
  await page.goto(server.start);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload(); // the version shows once the worker is active
  await expectVersion(page, VERSION);
}

/** Checks that the About screen (settings.md, About and feedback) and the line below the song list (install-offline.md, Updates) show the same version. */
async function expectVersion(page, version) {
  await page.evaluate(() => { location.hash = '#/about'; });
  await expect(page.locator('.about-card__version')).toHaveText(`Version ${version}`);
  await page.evaluate(() => { location.hash = '#/'; });
  await expect(page.locator('#app-version .version-line')).toHaveText(`Version ${version}`);
}

/** Closes every page of the app and opens it again: the next start. */
async function restart(context, server) {
  await Promise.all(context.pages().map((page) => page.close()));
  const page = await context.newPage();
  await page.goto(server.start);
  return page;
}

/** Makes the browser look for a new version now; returns whether one is waiting. */
async function checkForUpdate(page) {
  return page.evaluate(async () => {
    const registration = await navigator.serviceWorker.getRegistration();
    await registration.update();
    const worker = registration.installing;
    if (worker) {
      await new Promise((resolve) =>
        worker.addEventListener('statechange', () => ['installed', 'redundant'].includes(worker.state) && resolve()));
    }
    return Boolean(registration.waiting);
  });
}

/** Takes the network away: the browser is offline and the server is gone. */
async function goOffline(context, server) {
  await context.setOffline(true);
  server.http.closeAllConnections();
  await server.stop();
}

// Rule (Offline): after one visit with a network, the app starts and works without one —
// the song list, search and the fonts.
test('works offline after the first visit', async ({ context, page, server }) => {
  await firstVisit(page, server);
  await goOffline(context, server);

  const failed = [];
  context.on('requestfailed', (request) => failed.push(request.url()));
  const offline = await restart(context, server);
  await expect(offline.getByRole('heading', { name: 'Songs' })).toBeVisible();
  await offline.getByRole('searchbox', { name: 'Search songs' }).fill('greensleeves');
  await expect(offline.locator('.song-row')).toHaveCount(1);
  expect(await offline.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].filter((font) => font.status === 'loaded').map((font) => font.family);
  })).toContain('Bricolage Grotesque');
  await expectVersion(offline, VERSION);
  expect(failed, 'every file comes from the stored app').toEqual([]);
});

// Rules (Updates): a new version downloads in the background and is used from the
// next start; a reload alone keeps the current version. Old versions are removed.
test('a new version is used after all pages are closed and the app opened again', async ({ context, page, server }) => {
  await firstVisit(page, server);
  server.version = '2099.01.01';

  expect(await checkForUpdate(page)).toBe(true);
  await page.goto(server.start); // a reload of the Songs screen
  await expectVersion(page, VERSION);

  const restarted = await restart(context, server);
  await expectVersion(restarted, '2099.01.01');
  expect(await restarted.evaluate(() => caches.keys())).toEqual(['setlist-2099.01.01']);
});

// Rule (Updates): when the download of a new version fails, the app keeps working in
// its current version, also without a network.
test('a failed update keeps the current version', async ({ context, page, server }) => {
  await firstVisit(page, server);
  server.version = '2099.01.01';
  server.failing.add('styles/base.css');

  expect(await checkForUpdate(page)).toBe(false);
  await goOffline(context, server);

  const restarted = await restart(context, server);
  await expect(restarted.getByRole('heading', { name: 'Songs' })).toBeVisible();
  await expectVersion(restarted, VERSION);
  expect(await restarted.evaluate(() => caches.keys())).toEqual([`setlist-${VERSION}`]);
});

/** Checks that the page is the guide with its look and fonts, and the title of the given version. */
async function expectGuide(page, title = 'Play Setlist user guide') {
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
  await expect(page.getByRole('link', { name: 'Back', exact: true })).toBeVisible();
  // guide.css applied: the contents are a card on the surface, not a bare list.
  await expect(page.locator('.guide-contents')).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  expect(await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].filter((font) => font.status === 'loaded').map((font) => font.family);
  })).toContain('Bricolage Grotesque');
}

// Rule (user-guide.md, Offline): after one visit of the app with a network, the guide
// opens in full without one, at each form of its address and with a query after it.
test('the user guide opens offline at every form of its address', async ({ context, page, server }) => {
  await firstVisit(page, server);
  await goOffline(context, server);

  const failed = [];
  context.on('requestfailed', (request) => failed.push(request.url()));
  for (const [form, address] of [
    ['/guide/', '/guide/'],
    ['/guide', '/guide/'],
    ['/guide/index.html', '/guide/index.html'],
    ['/guide/?from=about', '/guide/?from=about'],
    ['/guide?from=about', '/guide/?from=about'],
  ]) {
    await page.goto(`${server.origin}${form}`);
    expect(page.url(), form).toBe(`${server.origin}${address}`);
    await expectGuide(page);
  }
  await page.getByRole('link', { name: 'Back', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Songs' })).toBeVisible();
  expect(failed, 'every file comes from the stored app').toEqual([]);
});

// Rule (terms-and-privacy.md, Offline): after one visit of the app with a network, the
// Terms and privacy page opens in full without one, at each form of its address.
test('the terms page opens offline at every form of its address', async ({ context, page, server }) => {
  await firstVisit(page, server);
  await goOffline(context, server);

  const failed = [];
  context.on('requestfailed', (request) => failed.push(request.url()));
  for (const [form, address, title = 'Terms and privacy', privacy = 'Privacy'] of [
    ['/terms/', '/terms/'],
    ['/terms', '/terms/'],
    ['/terms/index.html', '/terms/index.html'],
    ['/terms/#privacy', '/terms/#privacy'],
    ['/terms#privacy', '/terms/#privacy'],
    ['/terms?from=about', '/terms/?from=about'],
    ['/terms/sk', '/terms/sk', 'Podmienky a súkromie', 'Súkromie'],
  ]) {
    await page.goto(`${server.origin}${form}`);
    expect(page.url(), form).toBe(`${server.origin}${address}`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
    await expect(page.getByRole('heading', { name: privacy, level: 2 })).toBeVisible();
    // The guide's style sheet applied: the sections are cards on the surface.
    await expect(page.locator('.guide-section').first()).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  }
  await page.getByRole('link', { name: 'Späť', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Songs' })).toBeVisible();
  expect(failed, 'every file comes from the stored app').toEqual([]);
});

// Rules (user-guide.md, Offline; install-offline.md, Updates): going from the app to the
// guide and back is no new start — the running version stays, and a waiting new version
// changes neither the app nor the guide before the next start.
test('the user guide keeps the running version until the next start', async ({ context, page, server }) => {
  await firstVisit(page, server);
  await page.goto(`${server.origin}/guide/`);
  await expectGuide(page);
  await page.goto(server.start);
  await expectVersion(page, VERSION);

  server.version = '2099.01.01';
  expect(await checkForUpdate(page)).toBe(true);
  await page.goto(`${server.origin}/guide/`);
  await expectGuide(page);
  await page.goto(server.start);
  await expectVersion(page, VERSION);

  const restarted = await restart(context, server);
  await expectVersion(restarted, '2099.01.01');
  await restarted.goto(`${server.origin}/guide/`);
  await expectGuide(restarted, 'Play Setlist user guide 2099.01.01');
});

// Rule (Development): the dev server runs the app without a worker, so a reload shows
// edited files, and neither the About screen nor the Songs screen shows a version.
test('the dev server runs without a service worker', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Songs' })).toBeVisible();
  expect(await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length)).toBe(0);
  await expect(page.locator('.version-line')).toHaveCount(0);
  await page.goto('./#/about');
  await expect(page.getByRole('heading', { name: 'Play Setlist', level: 1 })).toBeVisible();
  await expect(page.locator('.about-card__version')).toHaveCount(0);
});
