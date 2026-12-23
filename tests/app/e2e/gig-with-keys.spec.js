// A gig and the songbook with the keys only, as with a foot pedal (product spec keyboard-and-pedal.md,
// "Choosing in a list", T-235; "Back between the tabs", T-239): Setlists screen → setlist →
// play mode → back → another song → back through the tabs,
// and, at a rehearsal, a song found and scrolled ("Songs screen", "Song view", T-240);
// the start rows, a held Enter, the marked row between the bars, and no mark for a user who
// taps. Which key does what and which row is next are unit tests (keys.test.js,
// list-keys.test.js, resume.test.js), and so is the size of the scroll steps (scroll-keys.test.js).

import { test, expect } from '@playwright/test';
import { expectNear } from '../pixels.js';
import { inStore } from '../stored.js';

const times = { createdAt: '2026-11-01T09:00:00.000Z', updatedAt: '2026-11-01T09:00:00.000Z' };
const SONGS = Array.from({ length: 12 }, (_, i) => ({
  id: `song-${i + 1}`, title: `Song ${i + 1}`, artist: 'Band', key: 'Am', format: 'plain', notation: 'international', text: 'Am', ...times,
}));
const GIG = { id: 'gig', name: 'Gig', songIds: SONGS.map((song) => song.id), ...times, updatedAt: '1990-01-01T09:00:00.000Z' }; // older than the two samples: the last row

const setlistRow = (page, name) => page.locator('.setlist-row__open', { hasText: name });
const songRow = (page, number) => page.locator('.song-row').nth(number - 1);
const playTitle = (page) => page.locator('.song-header h1');
const noRowMarked = (page) => expect(page.locator('.song-row:focus, .setlist-row__open:focus')).toHaveCount(0);

// The row has the focus and its ring, and is whole between the top and the bottom bar.
async function expectMarked(row) {
  await expect(row).toBeFocused();
  const seen = await row.evaluate((element) => {
    const box = element.getBoundingClientRect();
    return {
      ring: getComputedStyle(element.closest('.setlist-row') ?? element).outlineStyle,
      above: box.top - document.querySelector('.list-bar, .screen-bar').getBoundingClientRect().bottom,
      below: document.querySelector('.tab-bar, .action-bar').getBoundingClientRect().top - box.bottom,
    };
  });
  expect(seen.ring).toBe('dashed');
  expect(seen.above).toBeGreaterThanOrEqual(-0.5); // the browser scrolls by whole device pixels
  expect(seen.below).toBeGreaterThanOrEqual(-0.5);
}

test('a gig with the keys only', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('11 songs')).toBeVisible();
  await inStore(page, 'songs', 'put', SONGS);
  await inStore(page, 'setlists', 'put', [GIG]);
  await page.goto('./#/setlists');
  await expect(setlistRow(page, 'Gig')).toBeVisible();
  const { keyboard } = page;

  await test.step('nothing is marked until the first key, which marks the start row', async () => {
    await noRowMarked(page);
    await keyboard.press('PageDown');
    await expectMarked(page.locator('.setlist-row__open').first());
    await keyboard.press('ArrowDown');
    await keyboard.press('ArrowDown');
    await expectMarked(setlistRow(page, 'Gig'));
  });

  await test.step('Enter opens the setlist at its first song; held, it does not start it', async () => {
    await keyboard.down('Enter');
    await expectMarked(songRow(page, 1));
    await keyboard.down('Enter'); // a repeat of the held key
    await keyboard.up('Enter');
    await expectMarked(songRow(page, 1));
  });

  await test.step('the marked row stays between the bars, down to the last one', async () => {
    for (let number = 2; number <= 12; number++) {
      await keyboard.press('ArrowRight');
      await expectMarked(songRow(page, number));
    }
    await keyboard.press('ArrowRight');
    await expectMarked(songRow(page, 12));
  });

  await test.step('play, back to the song played last, another song', async () => {
    await keyboard.press('PageUp');
    await keyboard.press('Enter');
    await expect(playTitle(page)).toHaveText('Song 11');
    await keyboard.press('PageDown');
    await expect(playTitle(page)).toHaveText('Song 12');
    await keyboard.press('b');
    await expectMarked(songRow(page, 12)); // the last song: no Continue, still the start row
    await keyboard.press('ArrowLeft');
    await keyboard.press('ArrowLeft');
    await keyboard.press('Enter');
    await expect(playTitle(page)).toHaveText('Song 10');
    await keyboard.press('Backspace');
    await expectMarked(songRow(page, 10));
  });

  await test.step('back to the Setlists screen, at the setlist just played', async () => {
    await keyboard.press('b');
    await expectMarked(setlistRow(page, 'Gig'));
  });

  await test.step('Back goes on through the tabs, around to the setlists; Escape only leaves the search', async () => {
    const search = page.getByRole('searchbox');
    await keyboard.down('b');
    await expect(search).toBeVisible();
    await keyboard.down('b'); // a repeat of the held key
    await keyboard.up('b');
    await search.fill('Song 1');
    await keyboard.press('Escape');
    await expect(search).not.toBeFocused();
    await expect(search).toHaveValue('Song 1');
    await keyboard.press('Escape'); // nothing: were it Back too, the next key would lead to the setlists
    await keyboard.press('b');
    await expect(page.getByRole('heading', { name: 'Band', exact: true })).toBeVisible();
    await keyboard.press('Backspace');
    await expectMarked(setlistRow(page, 'Gig'));
  });

  await test.step('a user who taps sees no mark', async () => {
    await setlistRow(page, 'Gig').click();
    await expect(songRow(page, 10)).toBeInViewport(); // Continue
    await noRowMarked(page);
    await songRow(page, 10).click();
    await page.getByRole('button', { name: 'Close' }).click();
    await expect(songRow(page, 10)).toBeVisible();
    await noRowMarked(page);
  });
});

test('the songbook with the keys only', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto('./');
  await expect(page.getByText('11 songs')).toBeVisible();
  const text = Array.from({ length: 80 }, (_, i) => `Line ${i + 1}`).join('\n');
  await inStore(page, 'songs', 'put', SONGS.map((song) => ({ ...song, text })));
  await page.reload();
  const { keyboard } = page;
  const search = page.getByRole('searchbox');
  const scrollY = () => page.evaluate(() => window.scrollY);

  await test.step('from the search field to the first song found, and on', async () => {
    await search.fill('Song');
    await noRowMarked(page);
    await keyboard.press('PageDown');
    await expectMarked(songRow(page, 1));
    await keyboard.press('ArrowDown');
    await expectMarked(songRow(page, 2));
  });

  await test.step('Enter opens the song; the keys scroll its text, quick presses add up', async () => {
    const title = await songRow(page, 2).locator('.song-row__title').textContent();
    await keyboard.press('Enter');
    await expect(playTitle(page)).toHaveText(title ?? '');
    const third = await page.evaluate(() => (window.innerHeight - document.querySelector('.stage-bar').getBoundingClientRect().bottom) / 3);
    await keyboard.press('PageDown');
    await keyboard.press('PageDown');
    await expect(async () => expectNear(await scrollY(), 2 * third, 'two big steps')).toPass();
    await keyboard.press('ArrowUp');
    await expect.poll(scrollY).toBeLessThan(2 * third - 50);
  });

  await test.step('Enter goes to the start, Back to the marked song with the search kept', async () => {
    await keyboard.press('Enter');
    await expect.poll(scrollY).toBe(0);
    await keyboard.press('b');
    await expectMarked(songRow(page, 2));
    await expect(search).toHaveValue('Song');
  });

  await test.step('after a change of the search the keys start at the first song shown', async () => {
    await search.fill('Song 1');
    await keyboard.press('PageDown');
    await expectMarked(songRow(page, 1));
  });
});
