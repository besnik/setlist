// Columns on a wide screen (product spec songs.md, "Song view (M3)", Columns on a wide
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

const toggle = (page) => page.getByRole('button', { name: 'Columns' });
const larger = (page) => page.getByRole('button', { name: 'Larger text' });
const columns = (page) => page.locator('.song-sheet').evaluate((sheet) => {
  const count = getComputedStyle(sheet).columnCount;
  return count === 'auto' ? 1 : Number(count);
});
const appWidth = (page) => page.locator('#app').evaluate((app) => app.getBoundingClientRect().width);

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('./');
  await inStore(page, 'songs', 'put', FILE.songs);
  await inStore(page, 'setlists', 'put', FILE.setlists);
});

// Rules: one column by default; on a wide screen the toggle shows; a tap shows columns
// over the whole window width, another tap one column again in the 720 px column.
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
  await expect.poll(() => appWidth(page)).toBe(1280);

  await toggle(page).click();
  await expect(toggle(page)).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(() => columns(page)).toBe(1);
  await expect.poll(() => appWidth(page)).toBe(720);
});

// Rules: a block is never split between columns; the columns are about equally long;
// the page itself scrolls; the button scrolls back to the top.
test('blocks stay whole and the page scrolls', async ({ page }) => {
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

// Rule: never more columns than blocks; a song whose longest line is too wide for two
// columns shows no toggle and one column, and the stored choice does not change.
test('the number of columns follows the blocks and the longest line', async ({ page }) => {
  await page.goto(`./#/song/${TWO_BLOCKS}`);
  await toggle(page).click();
  await expect.poll(() => columns(page)).toBe(2);

  await page.goto(`./#/song/${LONG}`);
  await expect(page.locator('.song-sheet')).toBeVisible();
  await expect(toggle(page)).toBeHidden();
  await expect.poll(() => columns(page)).toBe(1);
  await expect.poll(() => appWidth(page)).toBe(720);
  expect(await page.evaluate(() => localStorage.getItem('setlist.columns'))).toBe('columns');

  await page.goto(`./#/song/${TALL_BLOCK}`);
  await expect(toggle(page)).toHaveAttribute('aria-pressed', 'true');
  const split = await page.locator('.sheet-block').evaluateAll((blocks) => blocks.filter((block) => block.getClientRects().length > 1).length);
  expect(split).toBe(0);
});

// Rules: the number changes with the font size and the window; the toggle hides when
// two columns no longer fit and comes back when they fit again.
test('the columns follow the font size and the window width', async ({ page }) => {
  await page.goto(`./#/song/${SHORT}`);
  await toggle(page).click();
  await expect.poll(() => columns(page)).toBe(3);
  await larger(page).click();
  await larger(page).click();
  await expect.poll(() => columns(page)).toBe(2);
  for (let i = 0; i < 6; i += 1) await larger(page).click();
  await expect(toggle(page)).toBeHidden();
  await expect.poll(() => columns(page)).toBe(1);

  await page.goto(`./#/song/${SHORT}`); // still 32 px; fresh at 16 px below
  await page.evaluate(() => localStorage.setItem('setlist.fontSize', '16'));
  await page.reload();
  await expect(toggle(page)).toBeVisible();
  await page.setViewportSize({ width: 700, height: 800 });
  await expect(toggle(page)).toBeHidden();
  await expect.poll(() => columns(page)).toBe(1);
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(toggle(page)).toBeVisible();
  await expect.poll(() => columns(page)).toBe(3);
});

// Rule: the choice is remembered across a reload and shared with play mode, where it
// stays when moving to another song and the toggle is decided again for each song.
test('the choice is remembered and shared with play mode', async ({ page }) => {
  await page.goto(`./#/song/${SHORT}`);
  await toggle(page).click();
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
  await expect.poll(() => page.locator('.play-bar__row').evaluate((row) => row.getBoundingClientRect().width)).toBe(1280);

  await toggle(page).click(); // one column, also for the Song view
  await expect.poll(() => columns(page)).toBe(1);
  await page.goto(`./#/song/${SHORT}`);
  await expect(toggle(page)).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(() => columns(page)).toBe(1);
});

// Rule: a phone in portrait shows no toggle and the M3 layout.
test('no toggle on a phone in portrait', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => localStorage.setItem('setlist.columns', 'columns'));
  await page.goto(`./#/song/${SHORT}`);
  await expect(page.locator('.song-sheet')).toBeVisible();
  await expect(toggle(page)).toBeHidden();
  await expect.poll(() => columns(page)).toBe(1);
});

// Rule: only a stage screen with columns lifts the 720 px limit; leaving it restores the limit.
test('leaving a Song view with columns keeps the other screens at 720 px', async ({ page }) => {
  await page.goto(`./#/song/${SHORT}`);
  await toggle(page).click();
  await expect.poll(() => appWidth(page)).toBe(1280);
  await page.getByRole('button', { name: 'Close' }).click();
  await expect(page.locator('.song-sheet')).toBeHidden();
  await expect.poll(() => appWidth(page)).toBe(720);
});
