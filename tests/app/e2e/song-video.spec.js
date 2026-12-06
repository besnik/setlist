// The video field of a song (product spec songs.md, "Video link" and "Song form";
// T-095, ADR P-0011): the song form saves a YouTube link as written (after cleaning),
// refuses a text that is not one with "Not a YouTube link.", shows a stored text that
// is not a link as stored, and an emptied field removes the video. What the Song view
// shows of the video is tested with the video block (T-103).

import { test, expect } from '@playwright/test';
import { inStore } from '../stored.js';

const GRACE = 'sample-amazing-grace';
const ID = 'dQw4w9WgXcQ';

const save = (page) => page.getByRole('button', { name: 'Save' });
const field = (page, label) => page.getByLabel(label, { exact: true });
const message = (page) => page.locator('#song-video-message');
const storedGrace = async (page) => (await inStore(page, 'songs', 'getAll')).find((song) => song.id === GRACE);

// Opens the edit form of Amazing Grace straight by its address.
async function openForm(page) {
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Songs' })).toBeVisible();
  await page.goto(`./#/song/${GRACE}/edit`);
  await expect(page.getByRole('heading', { name: 'Edit song' })).toBeVisible();
}

// Saves the video field with this text and waits for the Song view.
async function saveVideo(page, text) {
  await field(page, 'Video').fill(text);
  await save(page).click();
  await expect(page.getByRole('heading', { name: 'Amazing Grace' })).toBeVisible();
}

// Rules (Video link, Song form): every kind of link is saved as written, after the
// cleaning of a one-line field; the field is after Source with its hint.
test('a song is saved with each kind of YouTube link', async ({ page }) => {
  await openForm(page);
  const labels = await page.locator('.song-form .field-label').allTextContents();
  expect(labels.slice(-2)).toEqual(['Source', 'Video']);
  await expect(page.locator('#song-video-hint')).toHaveText('Optional, a YouTube link, e.g. https://youtu.be/…');
  await expect(field(page, 'Video')).toHaveAttribute('inputmode', 'url');

  const links = [
    `https://www.youtube.com/watch?v=${ID}&t=42s`,
    `https://m.youtube.com/watch?list=PL1&v=${ID}`,
    `https://music.youtube.com/watch?v=${ID}`,
    `https://www.youtube.com/shorts/${ID}/`,
    `https://youtube.com/live/${ID}`,
    `https://www.youtube.com/embed/${ID}`,
    `https://youtu.be/${ID}?si=abc`,
    `https://www.youtube-nocookie.com/embed/${ID}`,
    `YOUTU.BE/${ID}`,
  ];
  for (const link of links) {
    await saveVideo(page, link);
    expect((await storedGrace(page)).video, link).toBe(link);
    await page.getByRole('link', { name: 'Edit song' }).click();
    await expect(field(page, 'Video')).toHaveValue(link);
  }

  // Cleaned like the other one-line fields: spaces around and a tab removed.
  await saveVideo(page, `\t  https://youtu.be/${ID}  `);
  expect((await storedGrace(page)).video).toBe(`https://youtu.be/${ID}`);
});

// Rule (Video link): a text that is not a YouTube link is not saved: the message shows
// below the field, the field gets the focus and is marked invalid; an empty field is fine.
test('a text that is not a YouTube link shows a message and nothing is saved', async ({ page }) => {
  await openForm(page);
  const before = await storedGrace(page);
  for (const text of ['https://vimeo.com/123', `https://youtube.com.example.org/watch?v=${ID}`, 'https://www.youtube.com/playlist?list=PL1', `watch https://youtu.be/${ID}`, 'javascript:alert(1)']) {
    await field(page, 'Video').fill(text);
    await save(page).click();
    await expect(message(page)).toHaveText('Not a YouTube link.');
    await expect(field(page, 'Video')).toBeFocused();
    await expect(field(page, 'Video')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByRole('heading', { name: 'Edit song' })).toBeVisible();
    expect(await storedGrace(page), text).toEqual(before);
  }
  // A too long text gets the length message only.
  await field(page, 'Video').fill(`https://youtu.be/${ID}?si=${'x'.repeat(300)}`);
  await save(page).click();
  await expect(message(page)).toHaveText('Too long: 332 characters, at most 300.');
  // Fixed, the song is saved.
  await saveVideo(page, `https://youtu.be/${ID}`);
  expect((await storedGrace(page)).video).toBe(`https://youtu.be/${ID}`);
});

// Rules (Video link): given a stored text that is not a link (e.g. from a file), the
// form shows it as stored and Save shows the message until the user fixes or empties
// it; an emptied field removes the video.
test('a stored text that is not a link is shown as stored; emptying the field removes the video', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Songs' })).toBeVisible();
  const grace = await storedGrace(page);
  await inStore(page, 'songs', 'put', [{ ...grace, video: 'see the band website <b>x</b>' }]);
  await page.goto(`./#/song/${GRACE}/edit`);
  await expect(field(page, 'Video')).toHaveValue('see the band website <b>x</b>');
  await save(page).click();
  await expect(message(page)).toHaveText('Not a YouTube link.');

  await saveVideo(page, '');
  expect('video' in (await storedGrace(page))).toBe(false);
});

// Rule (Song form): a new song can have a video.
test('a new song is saved with a video', async ({ page }) => {
  await page.goto('./#/new');
  await field(page, 'Title').fill('Video song');
  await field(page, 'Video').fill(`youtu.be/${ID}`);
  await save(page).click();
  await expect(page.getByRole('heading', { name: 'Video song' })).toBeVisible();
  const added = (await inStore(page, 'songs', 'getAll')).find((song) => song.title === 'Video song');
  expect(added.video).toBe(`youtu.be/${ID}`);
});
