// Swipe in play mode (product spec play-mode.md, Swipe; task T-061): on a touch screen
// a swipe left is Next, a swipe right Previous; a vertical move still scrolls the song
// text. When a move is a swipe (60 px, mostly sideways, one finger, not from the bars)
// is unit-tested in tests/app/unit/swipe.test.js; the ends are those of the buttons.
// The fingers are real touches of the browser (Chrome DevTools Protocol,
// Input.dispatchTouchEvent), so the browser's own scrolling and `touch-action` take
// part as on a phone. Chromium only: Playwright has no touch moves for WebKit.

import { test, expect } from '@playwright/test';

const SAMPLE = 'sample-setlist';
const IDS = ['sample-amazing-grace', 'sample-greensleeves', 'sample-house-of-the-rising-sun', 'sample-when-the-saints', 'sample-a-od-presova'];
const playHash = (songId) => `#/play/setlist/${SAMPLE}/${songId}`;

test.skip(({ browserName }) => browserName !== 'chromium', 'touch moves need the Chrome DevTools Protocol');
test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 600 } });

const title = (page) => page.locator('.song-header h1');
const count = (page) => page.locator('.play-bar__count');
const hash = (page) => page.evaluate(() => location.hash);

// Fingers on the screen: `points` are [x, y] per finger for each step, from the touch
// to the lift, sent with small moves in between as a real finger does.
async function touch(page, steps) {
  const cdp = await page.context().newCDPSession(page);
  const points = (step) => step.map(([x, y], id) => ({ x, y, id }));
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: points(steps[0]) });
  for (let i = 1; i < steps.length; i += 1) {
    const [from, to] = [steps[i - 1], steps[i]];
    // A finger added in this step touches first, where the step puts it.
    if (to.length > from.length) await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: points([...from, ...to.slice(from.length)]) });
    for (let part = 1; part <= 5; part += 1) {
      const step = to.map(([x, y], finger) => {
        const [x0, y0] = from[finger] ?? [x, y];
        return [x0 + ((x - x0) * part) / 5, y0 + ((y - y0) * part) / 5];
      });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: points(step) });
    }
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await cdp.detach();
}

// One finger from (x, y) moved by (dx, dy) and lifted.
const swipe = (page, [x, y], [dx, dy]) => touch(page, [[[x, y]], [[x + dx, y + dy]]]);

async function play(page, songId) {
  await page.goto(`./${playHash(songId)}`);
  await expect(page.getByRole('button', { name: 'Next song' })).toBeVisible();
}

// The song stays: still this title and position after the move had its chance to act.
async function expectStays(page, songTitle, position) {
  await page.waitForTimeout(300);
  await expect(title(page)).toHaveText(songTitle);
  await expect(count(page)).toHaveText(position);
}

// Rules: a swipe to the left acts as Next, a swipe to the right as Previous, also the
// shortest one (60 px), and the address is replaced as with the buttons; any other move
// scrolls the song text as usual (`touch-action`) and never changes the song.
test('a swipe left shows the next song, a swipe right the one before', async ({ page }) => {
  await play(page, IDS[1]);
  const entries = await page.evaluate(() => history.length);

  await swipe(page, [300, 300], [-120, 10]);
  await expect(title(page)).toHaveText('House of the Rising Sun');
  await expect(count(page)).toHaveText('3 / 5');
  expect(await hash(page)).toBe(playHash(IDS[2]));

  await swipe(page, [100, 300], [60, 0]);
  await expect(title(page)).toHaveText('Greensleeves');
  await swipe(page, [100, 300], [150, -40]);
  await expect(title(page)).toHaveText('Amazing Grace');
  expect(await hash(page)).toBe(playHash(IDS[0]));
  expect(await page.evaluate(() => history.length)).toBe(entries);

  await test.step('a vertical move scrolls the song text', async () => {
    await page.setViewportSize({ width: 390, height: 480 });
    await play(page, IDS[2]);
    const larger = page.getByRole('button', { name: 'Larger text' });
    while (await larger.isEnabled()) await larger.click(); // the song is longer than the window
    expect(await page.evaluate(() => document.documentElement.scrollHeight > innerHeight + 200)).toBe(true);

    await swipe(page, [200, 350], [10, -250]);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(50);
    await expectStays(page, 'House of the Rising Sun', '3 / 5');
  });
});
