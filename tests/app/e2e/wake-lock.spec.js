// Screen stays on (product spec songs.md, "Song view (M003)", Screen stays on;
// play-mode.md, Font size and screen lock): the Song view and play mode hold a screen
// wake lock while shown — play mode one lock across moves — release it on close and
// ask again when the page becomes visible or the browser releases it while the page stays visible; an unexpected failure is logged as a
// warning (ARCHITECTURE.md, "Errors and logging"). Without the API, or when the browser
// refuses, nothing happens (ui/wake-lock.js returns early or ignores NotAllowedError).
// Headless browsers have no real screen lock, so a fake navigator.wakeLock records
// what the app asks for. That the screen really stays on, the CEO checks on a phone.

import { test, expect } from '@playwright/test';

const SONG = './#/song/sample-house-of-the-rising-sun';
const SAMPLE = 'sample-setlist';

// Replaces navigator.wakeLock with a fake that counts requests and held locks.
function fakeWakeLock() {
  window.wakeLockLog = { requests: 0, held: 0 };
  const log = window.wakeLockLog;
  const locks = [];
  // The browser's own release when the page is hidden.
  window.releaseWakeLocks = () => locks.forEach((lock) => lock.release());
  Object.defineProperty(navigator, 'wakeLock', {
    configurable: true,
    value: {
      async request(type) {
        if (type !== 'screen') throw new TypeError('unexpected type');
        log.requests += 1;
        log.held += 1;
        const listeners = [];
        const lock = {
          released: false,
          addEventListener: (type, listener) => type === 'release' && listeners.push(listener),
          async release() {
            if (lock.released) return;
            log.held -= 1;
            lock.released = true;
            listeners.forEach((listener) => listener(new Event('release')));
          },
        };
        locks.push(lock);
        return lock;
      },
    },
  });
}

// Sets the page's visibility as if the user switched apps; the browser then also
// releases the lock itself.
function setVisible(visible) {
  Object.defineProperty(document, 'visibilityState', { configurable: true, value: visible ? 'visible' : 'hidden' });
  if (!visible) window.releaseWakeLocks();
  document.dispatchEvent(new Event('visibilitychange'));
}

const log = (page) => page.evaluate(() => ({ ...window.wakeLockLog }));

// Rules: on while the Song view is shown; off again after closing.
test('the Song view holds the screen lock until it is closed', async ({ page }) => {
  const messages = [];
  page.on('console', (message) => messages.push({ type: message.type(), text: message.text() }));
  await page.addInitScript(fakeWakeLock);
  await page.goto('./');
  expect(await log(page)).toEqual({ requests: 0, held: 0 });

  await page.getByRole('link', { name: /House of the Rising Sun/ }).click();
  await expect.poll(() => log(page)).toEqual({ requests: 1, held: 1 });

  await page.getByRole('button', { name: 'Close' }).click();
  await expect(page.getByRole('searchbox')).toBeVisible();
  await expect.poll(() => log(page)).toEqual({ requests: 1, held: 0 });

  await test.step('back from another app, the lock is requested again (one, not two)', async () => {
    await page.goto(SONG);
    await page.reload(); // a fresh page: the fake counts from zero
    await expect.poll(() => log(page)).toEqual({ requests: 1, held: 1 });
    await page.evaluate(setVisible, false);
    await page.evaluate(setVisible, true);
    await expect.poll(() => log(page)).toEqual({ requests: 2, held: 1 });
    // A visibility event while the lock is still held asks for nothing more.
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    expect(await log(page)).toEqual({ requests: 2, held: 1 });
  });

  await test.step('released by the browser while the page stays visible, the lock is requested again', async () => {
    await page.evaluate(() => window.releaseWakeLocks());
    await expect.poll(() => log(page)).toEqual({ requests: 3, held: 1 });
  });

  await test.step('play mode holds one lock across moves', async () => {
    const next = page.getByRole('button', { name: 'Next song' });
    await page.goto(`./#/setlist/${SAMPLE}`);
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Sample setlist' })).toBeVisible();
    expect(await log(page)).toEqual({ requests: 0, held: 0 });
    await page.locator('.song-row').first().click();
    await expect.poll(() => log(page)).toEqual({ requests: 1, held: 1 });
    await next.click();
    await next.click();
    await expect(page.locator('.play-bar__count')).toHaveText('3 / 5');
    expect(await log(page)).toEqual({ requests: 1, held: 1 });

    await page.getByRole('button', { name: 'Close' }).click();
    await expect(page.getByRole('heading', { name: 'Sample setlist' })).toBeVisible();
    await expect.poll(() => log(page)).toEqual({ requests: 1, held: 0 });
  });

  await test.step('an unexpected failure of the lock (not a refusal) is logged as a warning', async () => {
    await page.evaluate(() => Object.defineProperty(navigator, 'wakeLock', {
      configurable: true,
      value: { request: () => Promise.reject(new TypeError('broken on purpose')) },
    }));
    await page.evaluate(() => { location.hash = '#/song/sample-house-of-the-rising-sun'; });
    await expect(page.getByRole('heading', { name: 'House of the Rising Sun' })).toBeVisible();
    await expect.poll(() => messages.filter(({ type, text }) => type === 'warning' && text.startsWith('[setlist]')).map(({ text }) => text))
      .toEqual([expect.stringMatching(/^\[setlist\] Screen lock not available/)]);
  });
});

