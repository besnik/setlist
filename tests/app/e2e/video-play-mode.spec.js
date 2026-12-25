// Videos in play mode (product spec play-mode.md, Content; settings.md, "Play mode
// (T-095)"): the Settings screen has the Play mode section with the checkbox row Show
// videos in play mode, off by default and saved as soon as it is changed; on, a song with
// a video shows the video block at its end, and a move to another song shows the box
// again. The stored setting is unit-tested (play-video-setting.test.js); a video while
// offline is in video-block.spec.js. Every request to YouTube is caught by the test
// and answered with a stub page: none leaves the machine.
// Not here (checked by hand, play-mode.md): a swipe or the arrow keys over a loaded
// player, which the frame from another site takes.

import { test, expect } from '@playwright/test';
import { inStore } from '../stored.js';

const TIME = '2026-12-01T10:00:00.000Z';
const ID = 'dQw4w9WgXcQ';
const OTHER_ID = 'abcdefghijk';
const record = (id, changes = {}) => ({
  id, title: `Song ${id}`, artist: 'Band', key: 'G', format: 'plain', notation: 'international',
  text: 'G     C   D\nAmazing grace', source: 'akordy.sk', createdAt: TIME, updatedAt: TIME, ...changes,
});
const SONGS = [
  record('first', { title: 'First', video: `https://youtu.be/${ID}` }),
  record('second', { title: 'Second', video: `https://www.youtube.com/watch?v=${OTHER_ID}` }),
  record('third', { title: 'Third' }),
];
const SETLIST = { id: 'gig', name: 'Gig', songIds: ['first', 'second', 'third'], createdAt: TIME, updatedAt: TIME };
const playHash = (songId) => `./#/play/setlist/gig/${songId}`;

const block = (page) => page.locator('.video-block');
const play = (page) => page.locator('[data-action="play-video"]');
const player = (page) => page.locator('.video-block__player');
const title = (page) => page.locator('.song-header h1');
const setting = (page) => page.getByRole('checkbox', { name: 'Show videos in play mode' });

let youtube;

test.beforeEach(async ({ page }) => {
  youtube = [];
  await page.route(/^https?:\/\/([^/]*\.)?(youtube(-nocookie)?\.com|youtu\.be|ytimg\.com|googlevideo\.com)\//, (route) => {
    youtube.push(route.request().url());
    return route.fulfill({ contentType: 'text/html', body: '<!DOCTYPE html><title>stub player</title><p>stub player</p>' });
  });
  await page.goto('./');
  await inStore(page, 'songs', 'put', SONGS);
  await inStore(page, 'setlists', 'put', [SETLIST]);
});

// Rules (Settings, Play mode): the section comes after Chords and before Theme, with the
// checkbox row and its text, off by default; a tap on the row's text turns it on and it
// is saved at once. Rules (Content): on, a song with a video shows the block at its end,
// below the source line, and nothing is loaded before the tap; a move shows the next
// song's box (the player is gone), a song without a video shows nothing; transposing
// keeps a loaded player.
test('on, play mode shows the video block and a move shows the box again', async ({ page }) => {
  await test.step('the Play mode section has the setting, off by default', async () => {
    await page.goto('./#/settings');
    await expect(page.getByRole('heading', { level: 2 })).toHaveText(['Language', 'Chords', 'Play mode', 'Theme', 'Sync', 'Live room', 'Data']);
    await expect(setting(page)).not.toBeChecked();
    await expect(page.locator('#settings-play-mode')).toContainText(
      'Songs with a YouTube link show the video at the end of the song, as in the Song view.',
    );
    await page.getByText('Songs with a YouTube link').click();
    await expect(setting(page)).toBeChecked();
    await expect.poll(() => page.evaluate(() => localStorage.getItem('setlist.playVideo'))).toBe('true');
  });

  await page.goto(playHash('first'));
  await expect(block(page)).toBeVisible();
  const order = await page.evaluate(() => [...document.querySelectorAll('.song-sheet, .song-source, .video-block, .play-bar')]
    .map((element) => element.className.split(' ')[0]));
  expect(order).toEqual(['song-sheet', 'song-source', 'video-block', 'play-bar']);
  await page.waitForLoadState('networkidle');
  expect(youtube).toEqual([]);

  await play(page).click();
  await expect(player(page)).toHaveAttribute('src', new RegExp(`/embed/${ID}\\?`));
  await page.evaluate(() => { document.querySelector('.video-block__player').marked = true; });
  await page.locator('[data-action="toggle-transpose"]').click();
  await page.getByRole('group', { name: 'Transpose' }).getByRole('button', { name: 'Transpose up' }).click();
  await expect(page.locator('.chord-line').first()).toContainText('Ab');
  expect(await page.evaluate(() => document.querySelector('.video-block__player').marked)).toBe(true);

  await page.getByRole('button', { name: 'Next song' }).click();
  await expect(title(page)).toHaveText('Second');
  await expect(player(page)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Play video: Second' })).toBeEnabled();
  await expect(page.getByRole('link', { name: 'Open in YouTube' })).toHaveAttribute('href', `https://www.youtube.com/watch?v=${OTHER_ID}`);
  await play(page).click();
  await expect(player(page)).toHaveAttribute('src', new RegExp(`/embed/${OTHER_ID}\\?`));

  await page.getByRole('button', { name: 'Next song' }).click();
  await expect(title(page)).toHaveText('Third');
  await expect(block(page)).toHaveCount(0);

  await page.getByRole('button', { name: 'Previous song' }).click();
  await expect(title(page)).toHaveText('Second');
  await expect(play(page)).toBeVisible();
  await expect(player(page)).toHaveCount(0);
});
