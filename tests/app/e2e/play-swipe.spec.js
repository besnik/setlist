// Swipe in play mode (product spec play-mode.md, Swipe; task T-061): on a touch screen
// a swipe left is Next, a swipe right Previous; a short or mostly vertical move, a move
// with a second finger and a move from the top bar or the play bar never change the
// song; nothing past either end; a vertical move still scrolls the song text.
// The fingers are real touches of the browser (Chrome DevTools Protocol,
// Input.dispatchTouchEvent), so the browser's own scrolling and `touch-action` take
// part as on a phone. Chromium only: Playwright has no touch moves for WebKit; the
// decision itself is unit-tested in tests/app/unit/swipe.test.js.

import { test, expect } from '@playwright/test';

const SAMPLE = 'sample-setlist';
const IDS = ['sample-amazing-grace', 'sample-greensleeves', 'sample-house-of-the-rising-sun', 'sample-when-the-saints'];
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

// Rule: a swipe to the left acts as Next, a swipe to the right as Previous, also the
// shortest one (60 px), and the address is replaced as with the buttons.
test('a swipe left shows the next song, a swipe right the one before', async ({ page }) => {
  await play(page, IDS[1]);
  const entries = await page.evaluate(() => history.length);

  await swipe(page, [300, 300], [-120, 10]);
  await expect(title(page)).toHaveText('House of the Rising Sun');
  await expect(count(page)).toHaveText('3 / 4');
  expect(await hash(page)).toBe(playHash(IDS[2]));

  await swipe(page, [100, 300], [60, 0]);
  await expect(title(page)).toHaveText('Greensleeves');
  await swipe(page, [100, 300], [150, -40]);
  await expect(title(page)).toHaveText('Amazing Grace');
  expect(await hash(page)).toBe(playHash(IDS[0]));
  expect(await page.evaluate(() => history.length)).toBe(entries);
});

// Rule: less than 60 px sideways, or as much up or down as sideways, is not a swipe.
test('a short or a mostly vertical move does not change the song', async ({ page }) => {
  await play(page, IDS[1]);
  await swipe(page, [300, 300], [-50, 0]);
  await swipe(page, [300, 200], [-100, 120]);
  await swipe(page, [300, 300], [-100, -100]);
  await expectStays(page, 'Greensleeves', '2 / 4');
});

// Rule: given the first or last song, a swipe in the direction with no song does nothing.
test('no swipe past either end', async ({ page }) => {
  await play(page, IDS[0]);
  await swipe(page, [100, 300], [150, 0]);
  await expectStays(page, 'Amazing Grace', '1 / 4');

  await play(page, IDS[3]);
  await swipe(page, [300, 300], [-150, 0]);
  await expectStays(page, 'When the Saints Go Marching In', '4 / 4');
});

// Rule: a second finger on the screen (e.g. a pinch) cancels the swipe. Chromium itself
// cancels both pointers when a second finger comes (pinch zoom stays the browser's);
// ui/swipe.js also cancels on its own (unit-tested) for a browser that does not.
test('a second finger cancels the swipe', async ({ page }) => {
  await play(page, IDS[1]);
  await touch(page, [
    [[300, 300]],
    [[300, 300], [300, 400]], // the second finger touches
    [[150, 300], [150, 400]], // both fingers moved left together
  ]);
  await expectStays(page, 'Greensleeves', '2 / 4');

  await swipe(page, [300, 300], [-120, 0]); // one finger again: a swipe
  await expect(title(page)).toHaveText('House of the Rising Sun');
});

// Rule: a move that starts on the top bar or the play bar is not a swipe.
test('a move from the top bar or the play bar is not a swipe', async ({ page }) => {
  await play(page, IDS[1]);
  const top = await page.locator('.stage-bar').boundingBox();
  const bottom = await page.locator('.play-bar__position').boundingBox();
  await swipe(page, [bottom.x + bottom.width - 10, bottom.y + bottom.height / 2], [-150, 0]);
  await swipe(page, [top.x + 200, top.y + top.height / 2], [-150, 0]);
  await swipe(page, [top.x + 100, top.y + top.height / 2], [150, 0]);
  await expectStays(page, 'Greensleeves', '2 / 4');
});

// Rule: any other move scrolls the song text as usual and never changes the song.
test('a vertical move scrolls the song text', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 480 });
  await play(page, IDS[2]);
  const larger = page.getByRole('button', { name: 'Larger text' });
  while (await larger.isEnabled()) await larger.click(); // the song is longer than the window
  expect(await page.evaluate(() => document.documentElement.scrollHeight > innerHeight + 200)).toBe(true);

  await swipe(page, [200, 350], [10, -250]);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(50);
  await expectStays(page, 'House of the Rising Sun', '3 / 4');
});
