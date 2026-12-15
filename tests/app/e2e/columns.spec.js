// Columns on a wide screen (product spec songs.md, "Song view (M003)", Columns on a wide
// screen, and the UX "Columns on a wide screen (T-093)"; play-mode.md, Font size and
// screen lock): the Columns toggle shows only when two columns of the song fit; it
// switches between one column and columns, the choice is remembered and shared with
// play mode; the number of columns follows the window, the font size, the longest line
// and the number of blocks; a block is never split; the page scrolls as before.
// The songs are the test songs of tests/app/fixtures/test-songs-columns.json (also for
// trying the feature by hand: import the file in the app).

import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { inStore } from '../stored.js';

const FILE = JSON.parse(readFileSync(new URL('../fixtures/test-songs-columns.json', import.meta.url), 'utf8'));
const LONG = 'test-columns-1-long-lines';
const SHORT = 'test-columns-3-short-lines';
const TWO_BLOCKS = 'test-columns-6-two-blocks';
const TALL_BLOCK = 'test-columns-7-one-tall-block';
const LONG_SONG = 'test-columns-8-very-long-song';
const SETLIST = 'test-columns-setlist';

const toggle = (page) => page.getByRole('button', { name: 'Columns', exact: true });
const larger = (page) => page.getByRole('button', { name: 'Larger text' });
const columns = (page) => page.locator('.song-sheet').evaluate((sheet) => {
  const count = getComputedStyle(sheet).columnCount;
  return count === 'auto' ? 1 : Number(count);
});
const appWidth = (page) => page.locator('#app').evaluate((app) => app.getBoundingClientRect().width);
// The page column with columns: centered in the window (the same space left and right)
// and as wide as the sheet with the gutters, never narrower than 720 px.
const pageColumn = (page) => page.evaluate(() => {
  const app = document.querySelector('#app').getBoundingClientRect();
  const sheet = document.querySelector('.song-sheet').getBoundingClientRect();
  const gutters = app.width - sheet.width;
  return {
    centered: Math.abs(app.left - (document.documentElement.clientWidth - app.right)) <= 1,
    fits: Math.abs(sheet.left - app.left - gutters / 2) <= 1 && (app.width === 720 || gutters <= 2 * 24 + 1),
  };
});

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('./');
  await inStore(page, 'songs', 'put', FILE.songs);
  await inStore(page, 'setlists', 'put', FILE.setlists);
});

// Rules: one column by default; on a wide screen the toggle shows; a tap shows columns
// in a centered page column as wide as they are, another tap one column again in the 720 px column; a block
// is never split; the choice is remembered and shared with play mode; leaving the screen
// restores the 720 px limit. How many columns fit (blocks, longest line, font size, window
// width) is decided by unit/columns.test.js.
test('the Columns toggle switches between one column and columns', async ({ page }) => {
  await page.goto(`./#/song/${SHORT}`);
  await expect(toggle(page)).toBeVisible();
  await expect(toggle(page)).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(() => columns(page)).toBe(1);
  await expect.poll(() => appWidth(page)).toBe(720);

  await toggle(page).click();
  await expect(toggle(page)).toHaveAttribute('aria-pressed', 'true');
  await expect(toggle(page)).toHaveCSS('background-color', 'rgb(194, 65, 12)');
  await expect.poll(() => columns(page)).toBe(3);
  await expect.poll(() => pageColumn(page)).toEqual({ centered: true, fits: true });

  await toggle(page).click();
  await expect(toggle(page)).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(() => columns(page)).toBe(1);
  await expect.poll(() => appWidth(page)).toBe(720);

  // Rules: a block is never split between columns; the columns are about equally long;
  // the page itself scrolls; the button scrolls back to the top.
  await test.step('blocks stay whole and the page scrolls', async () => {
    await page.goto(`./#/song/${LONG_SONG}`);
    await page.evaluate(() => window.scrollTo(0, 400));
    await toggle(page).click();
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await expect.poll(() => columns(page)).toBe(3);
    const split = await page.locator('.sheet-block').evaluateAll((blocks) => blocks.filter((block) => block.getClientRects().length > 1).length);
    expect(split).toBe(0);
    // The long song is taller than the window even in columns: the page scrolls.
    expect(await page.evaluate(() => document.documentElement.scrollHeight > window.innerHeight)).toBe(true);
    // Balanced: the columns end within one block's height of each other.
    const ends = await page.locator('.song-sheet > .sheet-block').evaluateAll((blocks) => {
      const byColumn = new Map();
      for (const block of blocks) {
        const { left, bottom } = block.getBoundingClientRect();
        byColumn.set(Math.round(left), Math.max(byColumn.get(Math.round(left)) ?? 0, bottom));
      }
      return [...byColumn.values()];
    });
    expect(ends).toHaveLength(3);
    expect(Math.max(...ends) - Math.min(...ends)).toBeLessThan(400);
  });

  // Rule (Video block, T-151): with columns the video block is centered under them;
  // with one column it is left-aligned with the text.
  await test.step('the video block is centered under the columns', async () => {
    const song = await inStore(page, 'songs', 'get', SHORT);
    await inStore(page, 'songs', 'put', [{ ...song, video: 'https://youtu.be/dQw4w9WgXcQ' }]);
    await page.goto(`./#/song/${SHORT}`);
    await page.reload();
    await expect.poll(() => columns(page)).toBe(3); // the choice of the previous step
    const center = (box) => box.x + box.width / 2;
    const sheet = await page.locator('.song-sheet').boundingBox();
    const video = await page.locator('.video-block').boundingBox();
    expect(Math.abs(center(video) - center(sheet))).toBeLessThanOrEqual(1);
    await toggle(page).click();
    await expect.poll(() => columns(page)).toBe(1);
    await expect.poll(async () => (await page.locator('.video-block').boundingBox()).x).toBeCloseTo((await page.locator('.song-sheet').boundingBox()).x, 0);
    await toggle(page).click(); // columns again, as the next step expects
  });

  // Rule: the choice is remembered across a reload and shared with play mode, where it
  // stays when moving to another song and the toggle is decided again for each song.
  await test.step('the choice is remembered and shared with play mode', async () => {
    // The choice of the previous step (columns) is still stored.
    await page.goto(`./#/song/${SHORT}`);
    await page.reload();
    await expect(toggle(page)).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(() => columns(page)).toBe(3);

    await page.goto(`./#/play/setlist/${SETLIST}/${LONG}`);
    await expect(page.locator('.song-sheet')).toBeVisible();
    await expect(toggle(page)).toBeHidden(); // the first song has long lines
    await page.getByRole('button', { name: 'Next song' }).click();
    await expect(page.locator('.song-header h1')).toHaveText(/Columns 2/);
    await expect(toggle(page)).toBeVisible();
    await expect.poll(() => columns(page)).toBe(2);
    await expect.poll(() => pageColumn(page)).toEqual({ centered: true, fits: true });
    // The play bar's row shares the page column's edges.
    const edges = (selector) => page.locator(selector).evaluate((el) => { const r = el.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right)]; });
    expect(await edges('.play-bar__row')).toEqual(await edges('#app'));

    await toggle(page).click(); // one column, also for the Song view
    await expect.poll(() => columns(page)).toBe(1);
    await page.goto(`./#/song/${SHORT}`);
    await expect(toggle(page)).toHaveAttribute('aria-pressed', 'false');
    await expect.poll(() => columns(page)).toBe(1);
  });

  // Rule: only a stage screen with columns widens the 720 px column; leaving it restores the limit.
  await test.step('leaving a Song view with columns keeps the other screens at 720 px', async () => {
    await page.goto('./'); // so that Close goes back to the Songs screen
    await page.goto(`./#/song/${SHORT}`);
    await toggle(page).click();
    await expect.poll(() => appWidth(page)).toBeGreaterThan(720);
    await page.getByRole('button', { name: 'Close' }).click();
    await expect(page.locator('.song-sheet')).toBeHidden();
    await expect.poll(() => appWidth(page)).toBe(720);
  });
});
