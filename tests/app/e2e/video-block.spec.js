// The video block in the Song view (product spec songs.md, "Video" in the Song view,
// Security and "Video block (T-095)"; ADR P-0011): a song with a readable YouTube link
// shows a box with a play button and Open in YouTube below the source line; nothing is
// loaded from YouTube before the tap; the tap puts the player in place of the box;
// offline the button is disabled with its reason and works again online. Every request
// to YouTube is caught by the test and answered with a stub page: none leaves the machine.

import { test, expect } from '@playwright/test';
import { inStore } from '../stored.js';

const TIME = '2026-12-01T10:00:00.000Z';
const ID = 'dQw4w9WgXcQ';
const EMBED = `https://www.youtube-nocookie.com/embed/${ID}?rel=0&playsinline=1&autoplay=1`;
const WATCH = `https://www.youtube.com/watch?v=${ID}`;
const OFFLINE = 'The video needs an internet connection.';
const record = (id, changes = {}) => ({
  id, title: `Song ${id}`, artist: 'Band', key: 'G', format: 'plain', notation: 'international',
  text: 'G     C   D\nAmazing grace', source: 'akordy.sk', createdAt: TIME, updatedAt: TIME, ...changes,
});
const SONGS = [
  record('video', { title: 'Video song', video: `https://youtu.be/${ID}` }),
  record('nosource', { title: 'No source', source: undefined, video: `https://www.youtube.com/shorts/${ID}` }),
  // Markup in the title and in the query of the link: neither reaches an address or markup.
  record('attack', { title: '<img src=x onerror="window.hit=1">"Hey', video: `https://www.youtube.com/watch?v=${ID}&x="><img/src=x/onerror=window.hit=1>` }),
];

const block = (page) => page.locator('.video-block');
const play = (page) => page.locator('[data-action="play-video"]');
const player = (page) => page.locator('.video-block__player');
const link = (page) => page.getByRole('link', { name: 'Open in YouTube' });

let youtube;

test.beforeEach(async ({ page }) => {
  youtube = [];
  await page.route(/^https?:\/\/([^/]*\.)?(youtube(-nocookie)?\.com|youtu\.be|ytimg\.com|googlevideo\.com)\//, (route) => {
    youtube.push(route.request().url());
    return route.fulfill({ contentType: 'text/html', body: '<!DOCTYPE html><title>stub player</title><p>stub player</p>' });
  });
  await page.goto('./');
  await inStore(page, 'songs', 'put', SONGS);
});

// Rules: the block is below the source line (below the text without a source): the box
// with the play button and the link; nothing is loaded from YouTube when the song opens; a
// song without a readable video shows nothing of it (unit/video-block.test.js).
test('a song with a video shows the box and the link, and loads nothing from YouTube', async ({ page }) => {
  await page.goto('./#/song/video');
  await expect(block(page)).toBeVisible();
  const order = await page.evaluate(() => [...document.querySelectorAll('.song-sheet, .song-source, .video-block')]
    .map((element) => element.className.split(' ')[0]));
  expect(order).toEqual(['song-sheet', 'song-source', 'video-block']);

  await expect(page.getByRole('button', { name: 'Play video: Video song' })).toBeEnabled();
  await expect(play(page)).toContainText('Play video');
  await expect(link(page)).toHaveAttribute('href', WATCH);
  await expect(link(page)).toHaveText('');
  await expect(link(page)).toHaveAttribute('target', '_blank');
  await expect(link(page)).toHaveAttribute('rel', 'noopener noreferrer');
  // T-151: one compact row: the box (at least 64 px high) and, at its right, the icon
  // link (T-120: a 44 x 44 px tap area, not over the box); the block at most 640 px wide.
  const box = await page.locator('.video-block__box').boundingBox();
  const area = await page.locator('.video-block').boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(64);
  expect(area.width).toBeLessThanOrEqual(640);
  const tap = await link(page).boundingBox();
  expect([tap.width, tap.height]).toEqual([44, 44]);
  expect(tap.x).toBeGreaterThanOrEqual(box.x + box.width);
  expect(Math.abs(tap.x + tap.width - (area.x + area.width))).toBeLessThanOrEqual(1);
  expect(Math.abs(tap.y + tap.height / 2 - (box.y + box.height / 2))).toBeLessThanOrEqual(1);
  const source = await page.locator('.song-source').boundingBox();
  expect(area.y - (source.y + source.height)).toBeGreaterThanOrEqual(32);

  await page.waitForLoadState('networkidle');
  expect(youtube).toEqual([]);

  await page.goto('./#/song/nosource');
  await expect(block(page)).toBeVisible();
  // Polled: the screen of the previous song may still be there for a moment.
  await expect.poll(() => page.evaluate(() => document.querySelector('.song-sheet').nextElementSibling === null
    && document.querySelector('#song-part').nextElementSibling.matches('.video-block'))).toBe(true);
  expect(youtube).toEqual([]);

  // Rule (Song form, Video link): a new song can have a video — saved from the form, its box shows.
  await test.step('a new song saved with a video shows the box', async () => {
    await page.goto('./#/new');
    await page.getByLabel('Title', { exact: true }).fill('Added video song');
    await page.getByLabel('Video', { exact: true }).fill(`youtu.be/${ID}`);
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByRole('heading', { name: 'Added video song' })).toBeVisible();
    await expect(block(page)).toBeVisible();
    const added = (await inStore(page, 'songs', 'getAll')).find((song) => song.title === 'Added video song');
    expect(added.video).toBe(`youtu.be/${ID}`);
    expect(youtube).toEqual([]);
  });

  // Rules: the tap loads the player in place of the box, at 16:9 as wide as the block
  // (T-151), with the privacy-friendly address, limited permissions and referrer, a
  // title; the focus moves into it; the link stays, above the player at its right. Closing and opening the song shows the box again.
  await test.step('a tap puts the player in place of the box', async () => {
    await page.goto('./#/song/video');
    await expect(play(page)).toBeVisible();
    const area = await page.locator('.video-block').boundingBox();
    await play(page).click();

    await expect(player(page)).toHaveAttribute('src', EMBED);
    await expect(player(page)).toHaveAttribute('title', 'Video: Video song');
    await expect(player(page)).toHaveAttribute('allow', 'autoplay; encrypted-media; picture-in-picture; fullscreen');
    await expect(player(page)).toHaveAttribute('allowfullscreen', '');
    await expect(player(page)).toHaveAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    expect(await player(page).getAttribute('sandbox')).toBeNull();
    await expect(player(page)).toBeFocused();
    await expect(play(page)).toHaveCount(0);
    await expect(link(page)).toBeVisible();
    const after = await page.locator('.video-block__box').boundingBox();
    expect(after.width).toBeCloseTo(area.width, 0);
    expect(after.width / after.height).toBeCloseTo(16 / 9, 1);
    const tap = await link(page).boundingBox();
    expect(tap.y + tap.height).toBeLessThanOrEqual(after.y);
    expect(Math.abs(tap.x + tap.width - (after.x + after.width))).toBeLessThanOrEqual(1);
    await expect.poll(() => youtube).toContain(EMBED);

    await page.getByRole('button', { name: 'Close' }).click();
    await page.goto('./#/song/video');
    await expect(play(page)).toBeVisible();
    await expect(player(page)).toHaveCount(0);
  });

  // Rule: transposing renders the song again but leaves a playing video alone.
  await test.step('transposing keeps a loaded player', async () => {
    await page.goto('./#/song/video');
    await play(page).click();
    await expect(player(page)).toBeVisible();
    await page.evaluate(() => { document.querySelector('.video-block__player').marked = true; });

    await page.locator('[data-action="toggle-transpose"]').click();
    await page.getByRole('group', { name: 'Transpose' }).getByRole('button', { name: 'Transpose up' }).click();
    await expect(page.locator('.chord-line').first()).toContainText('Ab');
    expect(await page.evaluate(() => document.querySelector('.video-block__player').marked)).toBe(true);
  });
});

// Rules: offline the button is disabled with the message; online again it works without
// reopening the song; a loaded player stays when the connection drops.
test('offline the button is disabled with its reason, online it works again', async ({ page, context }) => {
  await context.setOffline(true);
  await page.goto('./#/song/video');
  await expect(play(page)).toBeDisabled();
  await expect(play(page)).toContainText(OFFLINE);
  await expect(play(page)).toHaveAccessibleDescription(OFFLINE);
  await play(page).click({ force: true });
  await expect(player(page)).toHaveCount(0);

  await context.setOffline(false);
  await expect(play(page)).toBeEnabled();
  await expect(play(page)).toContainText('Play video');

  await context.setOffline(true);
  await expect(play(page)).toBeDisabled();
  await context.setOffline(false);
  await play(page).click();
  await expect(player(page)).toBeVisible();
  await context.setOffline(true);
  await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 100)));
  await expect(player(page)).toHaveAttribute('src', EMBED);
  await context.setOffline(false);
});

// Rule (Security): the player and the link are built from the video id only; the title
// is only text. Nothing of the stored text reaches an address, an attribute or markup.
test('markup in the title or the link never reaches the page', async ({ page }) => {
  await page.goto('./#/song/attack');
  await expect(play(page)).toHaveAttribute('aria-label', 'Play video: <img src=x onerror="window.hit=1">"Hey');
  await expect(link(page)).toHaveAttribute('href', WATCH);
  await play(page).click();
  await expect(player(page)).toHaveAttribute('src', EMBED);
  await expect(player(page)).toHaveAttribute('title', 'Video: <img src=x onerror="window.hit=1">"Hey');
  expect(await page.locator('.video-block img').count()).toBe(0);
  expect(await page.evaluate(() => window.hit)).toBeUndefined();
});
