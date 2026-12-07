// The conflict question of Import file… (product spec import-export.md: Conflicts,
// Keep both; design: "Questions and messages", guidelines "Dialog with stacked
// buttons"): the question's texts, buttons and focus, Keep both, and a long list on a
// small screen. WebKit once scrolled this dialog to its end (#117), so both tests stay
// e2e; the choices and their records are rules of the import plan (import-plan.test.js),
// closing a dialog is checked once (add-song).

import { test, expect } from '@playwright/test';
import { inStore } from '../stored.js';

const moreButton = (page) => page.getByRole('button', { name: 'More' });
const dialogNamed = (page, title) => page.getByRole('dialog', { name: title });
const songsQuestion = (page) => dialogNamed(page, 'Some songs differ from yours');
const focusedName = (page) => page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent);

const TIMES = { createdAt: '2026-09-01T08:00:00.000Z', updatedAt: '2026-09-02T08:00:00.000Z' };
const SAINTS = 'sample-when-the-saints';
const SAINTS_TITLE = 'When the Saints Go Marching In';

/** The text of a Setlist file with these songs and setlists. */
const setlistFile = ({ songs = [], setlists = [] } = {}) =>
  JSON.stringify({ app: 'setlist', fileVersion: 1, exportedAt: '2026-11-30T10:00:00.000Z', songs, setlists });

/** Chooses Import file… in the More menu and gives the file chooser a file. */
async function importFile(page, content) {
  const choosing = page.waitForEvent('filechooser');
  await moreButton(page).click();
  await page.getByRole('menuitem', { name: 'Import file…' }).click();
  await (await choosing).setFiles({ name: 'songs.json', mimeType: 'application/json', buffer: Buffer.from(content) });
}

/** Expects the result message with this title and lines and closes it. */
async function expectResult(page, title, lines) {
  const shown = dialogNamed(page, title);
  await expect(shown.locator('p')).toHaveText(lines);
  await shown.getByRole('button', { name: 'Close' }).click();
  await expect(shown).toBeHidden();
  await expect.poll(() => focusedName(page)).toBe('More');
}

/** The stored songs and setlists, sorted by id. */
async function stored(page) {
  const byId = (a, b) => (a.id < b.id ? -1 : 1);
  return {
    songs: (await inStore(page, 'songs', 'getAll')).sort(byId),
    setlists: (await inStore(page, 'setlists', 'getAll')).sort(byId),
  };
}

const storedSong = async (page, id) => (await inStore(page, 'songs', 'getAll')).find((record) => record.id === id);
const songsTitled = async (page, title) => (await inStore(page, 'songs', 'getAll')).filter((record) => record.title === title);

/** The app on the Songs screen with the sample songs; returns the stored Saints song. */
async function start(page) {
  await page.goto('./');
  await expect(moreButton(page)).toBeVisible();
  return storedSong(page, SAINTS);
}

// Rules (Conflicts): the question shows before anything is saved — its title, the
// summary line, the list, the four stacked buttons; the title has the focus and the
// dialog opens scrolled to its top. Keep both (case B): the song of the file is added
// with " (2)" and a new id, and the file's setlist points to the added song.
test('the question about a song with the same id, and Keep both', async ({ page }) => {
  const saints = await start(page);
  const before = await stored(page);
  const fileSaints = { ...saints, text: 'Other words', updatedAt: '2026-10-01T08:00:00.000Z' };
  const newSong = { id: 'friend-1', title: 'From a friend', artist: '', key: '', format: 'plain', notation: 'unknown', text: 'la', ...TIMES };
  const grace = await storedSong(page, 'sample-amazing-grace');
  await importFile(page, setlistFile({
    songs: [fileSaints, newSong, grace],
    setlists: [{ id: 'gig', name: 'Friday gig', songIds: [SAINTS, 'friend-1'], ...TIMES }],
  }));

  const question = songsQuestion(page);
  await expect(question).toBeVisible();
  await expect(question.locator('p').first()).toHaveText('In the file: 1 new song and 1 new setlist, 1 song you already have, 1 song that differs.');
  await expect(question.getByText('These differ from your versions:')).toBeVisible();
  await expect(question.locator('li')).toHaveText([`${SAINTS_TITLE} — Traditional`]);
  await expect(question.getByRole('button')).toHaveText(['Keep both', 'Replace mine', 'Skip', 'Cancel']);
  await expect.poll(() => focusedName(page)).toBe('Some songs differ from yours');
  expect(await question.evaluate((element) => element.scrollTop)).toBe(0);
  expect(await stored(page), 'nothing is saved before the choice').toEqual(before);

  await question.getByRole('button', { name: 'Keep both' }).click();
  await expectResult(page, 'Import done', ['Added: 2 songs, 1 setlist.', 'Already on this device: 1 song.']);
  await expect(page.getByText('9 songs')).toBeVisible();
  await expect(page.locator('.song-row', { hasText: `${SAINTS_TITLE} (2)` })).toBeVisible();

  expect(await storedSong(page, SAINTS), 'yours is kept').toEqual(saints);
  const [copy] = await songsTitled(page, `${SAINTS_TITLE} (2)`);
  expect(copy.id).toMatch(/^[0-9a-f-]{36}$/);
  expect(copy).toEqual({ ...fileSaints, id: copy.id, title: `${SAINTS_TITLE} (2)` });
  const gig = (await inStore(page, 'setlists', 'getAll')).find((record) => record.id === 'gig');
  expect(gig.songIds).toEqual([copy.id, 'friend-1']);
});

// Rule and design: at most 20 lines, then "and 6 more"; on a phone in landscape the
// question scrolls inside the dialog, opens at its top, and every button can be reached.
// On a 320 px phone a long name ends with an ellipsis and the page never scrolls sideways.
test('a long list on a small screen', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 360 });
  const saints = await start(page);
  const long = { ...saints, id: 'long', title: `${SAINTS_TITLE} ${'and again '.repeat(15)}`.trim() };
  await inStore(page, 'songs', 'put', [long]);
  const songs = Array.from({ length: 25 }, (_, index) => ({ ...saints, id: `copy-${index + 1}`, text: `Verse ${index + 1}` }));
  await importFile(page, setlistFile({ songs: [{ ...long, text: 'x' }, ...songs] }));
  const question = songsQuestion(page);
  await expect(question.locator('li')).toHaveCount(21);
  await expect(question.locator('li').last()).toHaveText('and 6 more');
  expect(await question.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(true);
  await expect.poll(() => focusedName(page)).toBe('Some songs differ from yours');
  await page.waitForTimeout(200); // WebKit scrolled to a focused last button only after opening
  expect(await question.evaluate((element) => element.scrollTop)).toBe(0);
  await expect(question.getByRole('heading')).toBeInViewport();
  const box = await question.boundingBox();
  expect(box.height).toBeLessThanOrEqual(360 * 0.85 + 1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(640);

  await test.step('on a 320 px phone', async () => {
    await page.setViewportSize({ width: 320, height: 568 });
    const line = question.locator('li').first();
    await expect(line).toContainText(long.title);
    // Polled: the layout of the resized window may come a moment later (WebKit).
    await expect.poll(() => line.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true);
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    await expect.poll(async () => (await question.boundingBox()).width).toBeLessThanOrEqual(320);
  });

  await question.getByRole('button', { name: 'Keep both' }).click(); // scrolled into view
  await expectResult(page, 'Import done', ['Added: 26 songs.']);
  expect(await songsTitled(page, `${SAINTS_TITLE} (26)`)).toHaveLength(1);
});
