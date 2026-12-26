// The guest setlist of a live room (product spec live-room.md, Guest setlist; T-221): one
// walk from the setlist a room delivered over Save to my library (T-226) to its Remove. Joining a room is
// join-room.spec.js; here the setlist is saved through the repository function it calls.
// Unit-tested elsewhere: the check of the record (guest-setlist.test.js), the card's words
// (band-view.test.js), where play mode closes to (routes.test.js). Reset data is a step of
// reset-data.spec.js, the 320 px check of layout.spec.js.

import { test, expect } from '@playwright/test';
import { inStore } from '../stored.js';

const times = { createdAt: '2026-12-01T10:00:00.000Z', updatedAt: '2026-12-01T10:00:00.000Z' };
const song = (id, title) => ({ id, title, artist: 'Leader', key: 'C', text: 'C\nla la', format: 'plain', notation: 'international', ...times });
const roomSetlist = (name, songs) => ({ setlist: { id: 'sample-setlist', name, songIds: songs.map(({ id }) => id), ...times }, songs });
// Ids of the library's samples: a guest setlist never mixes with them.
const FRIDAY = roomSetlist('Friday <b>gig</b>', [song('sample-amazing-grace', 'First'), song('two', '<img src=x>'), song('three', 'Third')]);

test('a guest setlist is played offline, stays out of the library, is replaced and removed', async ({ page, context }) => {
  const receive = (room, setlist) => page.evaluate(
    async ([name, content]) => { await (await import(new URL('src/data/guest-setlist-repository.js', document.baseURI).href)).saveGuestSetlist(name, content); },
    [room, setlist],
  );
  const title = page.locator('.song-header h1');
  const play = page.getByRole('link', { name: 'Play', exact: true });
  const resume = page.getByRole('link', { name: 'Continue' });

  await page.goto('./');
  await expect(page.getByText('11 songs')).toBeVisible();
  const library = { songs: await inStore(page, 'songs', 'getAll'), setlists: await inStore(page, 'setlists', 'getAll') };
  await receive('Barn', FRIDAY);
  await page.goto('./#/band');

  await test.step('it plays without a network, read-only', async () => {
    await expect(page.getByRole('heading', { name: 'Friday <b>gig</b>' })).toBeVisible();
    await context.setOffline(true);
    await play.click();
    await expect(title).toHaveText('First');
    await expect(page.getByRole('link', { name: 'Edit song' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Next song' }).click();
    await expect(title).toHaveText('<img src=x>');
    await expect(page.locator('.play-bar__count')).toHaveText('2 / 3');
    expect(await page.evaluate(() => location.hash)).toBe('#/play/guest/two');
  });

  await test.step('a transposition is kept on the device, also after a reload', async () => {
    await page.locator('.song-header .key-chip').click();
    await page.locator('[data-action="transpose-up"]').click();
    await expect(page.locator('.song-header .key-chip')).toContainText('Db');
    await context.setOffline(false);
    await page.reload();
    await expect(title).toHaveText('<img src=x>');
    await expect(page.locator('.song-header .key-chip')).toContainText('Db');
  });

  await test.step('closing goes back to the card, which continues at the remembered song', async () => {
    await page.getByRole('button', { name: 'Close' }).click();
    await expect(resume).toHaveAttribute('href', '#/play/guest/two');
  });

  await test.step('the library and the backup reminder know nothing of it', async () => {
    expect({ songs: await inStore(page, 'songs', 'getAll'), setlists: await inStore(page, 'setlists', 'getAll') }).toEqual(library);
    expect(await page.evaluate(() => localStorage.getItem('setlist.backup'))).toBeNull();
  });

  await test.step('Save to my library asks about what differs, saves and keeps the card', async () => {
    const save = page.getByRole('button', { name: 'Save to my library' });
    const question = page.getByRole('dialog', { name: 'Some items differ from yours' });
    await save.click();
    await expect(question).toContainText('In the setlist: 2 new songs, 1 song and 1 setlist that differ.');
    await question.getByRole('button', { name: 'Cancel' }).click();
    await expect(save).toBeFocused();
    expect(await inStore(page, 'songs', 'getAll')).toEqual(library.songs);

    await save.click();
    await question.getByRole('button', { name: 'Keep both' }).click();
    const saved = page.getByRole('dialog', { name: 'Saved to your library' });
    await expect(saved).toContainText('Added: 3 songs, 1 setlist.');
    await saved.getByRole('button', { name: 'Close' }).click();
    const [songs, setlists] = [await inStore(page, 'songs', 'getAll'), await inStore(page, 'setlists', 'getAll')];
    expect(songs).toHaveLength(library.songs.length + 3);
    expect(songs).toEqual(expect.arrayContaining(library.songs));
    const added = setlists.find(({ name }) => name === 'Friday <b>gig</b> (2)');
    expect(added.songIds.map((id) => songs.find((record) => record.id === id).title)).toEqual(['First (2)', '<img src=x>', 'Third']);
    expect(songs.find(({ id }) => id === 'two').transpose, 'as on this device').toBe(1);
    await expect(resume).toHaveAttribute('href', '#/play/guest/two');
  });

  await test.step('a setlist from a new room replaces it and forgets its place', async () => {
    await receive('Club', roomSetlist('Saturday', FRIDAY.songs));
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Saturday' })).toBeVisible();
    await expect(play).toHaveAttribute('href', '#/play/guest/sample-amazing-grace');
    expect(await inStore(page, 'guest', 'getAll')).toHaveLength(1);
  });

  await test.step('a song the new setlist no longer has shows the Band screen, not its neighbour', async () => {
    await play.click();
    await page.getByRole('button', { name: 'Next song' }).click();
    await expect(title).toHaveText('<img src=x>');
    await page.getByRole('button', { name: 'Close' }).click();
    await expect(resume).toHaveAttribute('href', '#/play/guest/two');
    await receive('Club', roomSetlist('Saturday', [FRIDAY.songs[0], FRIDAY.songs[2]]));
    await page.goto('./#/play/guest/two');
    await expect(page).toHaveURL(/#\/band$/);
    // Play, not Continue: the Band screen drawn again, not the one shown before.
    await expect(play).toHaveAttribute('href', '#/play/guest/sample-amazing-grace');
  });

  await test.step('Remove asks first; then its address shows the Band screen', async () => {
    const question = page.getByRole('dialog', { name: 'Remove “Saturday”?' });
    const remove = page.getByRole('button', { name: 'Remove', exact: true });
    await remove.click();
    await question.getByRole('button', { name: 'Cancel' }).click();
    await expect(play).toBeVisible();
    await remove.click();
    await question.getByRole('button', { name: 'Remove' }).click();
    await expect(page.getByText('Play one setlist together.')).toBeVisible();
    await expect(play).toHaveCount(0);
    expect(await inStore(page, 'guest', 'getAll')).toEqual([]);
    await page.goto('./#/play/guest/two');
    await expect(page).toHaveURL(/#\/band$/);
    await expect(page.getByRole('heading', { name: 'Live room' })).toBeVisible();
  });
});
