// The private note of a song (product spec songs.md, "Private note", T-232): written in
// the edit form, stored, shown in the Song view and in play mode, folded to 5 lines with
// More and Less. The 5 lines and what is cut off are browser layout, which a unit test
// cannot measure. The rules of the field, the file, the sync and the live room are unit
// tests (song-fields, library-file, import-plan, sync-file, room-client).

import { test, expect } from '@playwright/test';
import { inStore } from '../stored.js';

const SONG = 'sample-greensleeves';
const SHORT = 'Capo 3\nslower intro';
const LONG = 'one\ntwo\nthree\nfour\nfive\nsix\nlast line';

const field = (page) => page.getByLabel('Private note', { exact: true });
const text = (page) => page.locator('.song-note__text');
const toggle = (page) => page.locator('.song-note__more');
const height = (page) => text(page).evaluate((element) => element.clientHeight);

async function saveNote(page, note) {
  await page.getByRole('link', { name: 'Edit song' }).click();
  await field(page).fill(note);
  await page.getByRole('button', { name: 'Save' }).click();
}

// One flow (testing.md, one test per flow).
test('a private note is saved, shown under the artist and folded when long', async ({ page }) => {
  await test.step('a note over the limit is not saved, and nothing is cut off', async () => {
    await page.goto(`./#/song/${SONG}`);
    await expect(text(page)).toHaveCount(0);
    await saveNote(page, 'x'.repeat(1001));
    await expect(page.getByText('Too long: 1001 characters, at most 1000.')).toBeVisible();
    await expect(field(page)).toBeFocused();
  });

  await test.step('a short note is stored and shown whole, without More', async () => {
    await field(page).fill(`  ${SHORT}\n`);
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(text(page)).toHaveText(SHORT, { useInnerText: true });
    await expect(toggle(page)).toBeHidden();
    expect((await inStore(page, 'songs', 'get', SONG)).privateNote).toBe(SHORT);
  });

  await test.step('a long note is folded; a tap on it opens it, Less folds it', async () => {
    await saveNote(page, LONG);
    await expect(toggle(page)).toHaveText('More');
    await expect(toggle(page)).toHaveAttribute('aria-expanded', 'false');
    const folded = await height(page);
    const box = await text(page).boundingBox();
    await page.mouse.click(box.x + 20, box.y + 10); // the text, not the button's words
    await expect(toggle(page)).toHaveText('Less');
    await expect(toggle(page)).toHaveAttribute('aria-expanded', 'true');
    expect(await height(page)).toBeGreaterThan(folded);
    // Drawn again with the transposition: still open.
    await page.locator('.song-header .key-chip').click();
    await page.getByRole('button', { name: 'Transpose up' }).click();
    await expect(toggle(page)).toHaveText('Less');
    await toggle(page).click();
    await expect(toggle(page)).toHaveText('More');
    expect(await height(page)).toBe(folded);
  });

  await test.step('play mode shows it folded again for each song', async () => {
    await page.goto(`./#/play/setlist/sample-setlist/${SONG}`);
    await toggle(page).click();
    await expect(toggle(page)).toHaveText('Less');
    await page.getByRole('button', { name: 'Next song' }).click();
    await expect(text(page)).toHaveCount(0);
    await page.getByRole('button', { name: 'Previous song' }).click();
    await expect(toggle(page)).toHaveText('More');
  });

  // Bug: the width changes with no window resize and the note becomes too long, so the
  // ResizeObserver changes its own height: "loop completed with undelivered notifications",
  // shown to the user as "Something went wrong".
  await test.step('full screen folds a note that no longer fits, without an error', async () => {
    await page.setViewportSize({ width: 390, height: 750 });
    await page.goto(`./#/song/${SONG}`);
    await saveNote(page, `${'slow '.repeat(30)}end`);
    await expect(text(page)).toContainText('slow end');
    await page.goto(`./#/play/setlist/sample-setlist/${SONG}`);
    await expect(text(page)).toContainText('slow end');
    await expect(toggle(page)).toBeHidden(); // at most 5 lines
    await page.locator('[data-action="toggle-full-screen"]:visible').first().click(); // narrower: 6 lines
    await expect(toggle(page)).toBeVisible();
    await expect(page.getByText('Something went wrong')).toHaveCount(0);
  });
});
