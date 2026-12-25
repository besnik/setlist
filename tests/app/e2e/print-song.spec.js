// Print a song (product spec songs.md, "Print a song (M101)"): the Print song item of
// the Song view's More menu opens the system's print dialog once the menu has closed;
// the print styles (styles/print.css) keep only the song — the title, the artist, the
// key and the sheet — dark on white in the dark theme, at a fixed size in two columns
// whatever the screen's font size; another screen prints as it shows. How sections
// fall on pages is checked by hand on a real print preview (the CEO).

import { test, expect } from '@playwright/test';
import { inStore } from '../stored.js';

const BLACK = 'rgb(0, 0, 0)';
const WHITE = 'rgb(255, 255, 255)';
const times = { createdAt: '2026-10-01T08:00:00.000Z', updatedAt: '2026-10-02T08:00:00.000Z' };
const SONG = {
  id: 'printed',
  title: 'Printed Song',
  artist: 'Some Band',
  key: 'G',
  format: 'chordpro',
  notation: 'international',
  transpose: 2,
  text: '{start_of_verse}\n[G]One line [Xq7]here\n{end_of_verse}\n\n{start_of_chorus}\n[C]Chorus [D]line\n{end_of_chorus}',
  source: 'example.com',
  video: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
  ...times,
};

const style = (locator, property) => locator.evaluate((element, name) => getComputedStyle(element)[name], property);

/** Opens the stored song in the Song view. */
async function openSong(page) {
  await page.goto('./');
  await expect(page.getByText('11 songs')).toBeVisible();
  await inStore(page, 'songs', 'put', [SONG]);
  await page.goto('./#/song/printed');
  await expect(page.getByRole('heading', { name: 'Printed Song' })).toBeVisible();
}

// Rules: the More menu of the Song view has Export song and Print song; choosing Print
// song closes the menu and opens the print dialog (once). The paper holds the title, the artist, the key (transposed, as the chip shows
// it) and the sheet, never the bars and buttons, the video block, the warning of
// unreadable chords, the source line or the update notice; dark on white in the dark
// theme, chords bold in black, an unreadable chord without its mark; the screen's font
// size (A+) and columns change nothing; another screen prints as it shows.
test('the print holds only the song, dark on white at a fixed size', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('setlist.theme', 'dark');
    window.printCalls = 0;
    window.print = () => { window.printCalls += 1; };
  });
  await openSong(page);
  await test.step('Print song closes the menu and opens the print dialog', async () => {
    await page.getByRole('button', { name: 'More' }).click();
    await expect(page.getByRole('menuitem')).toHaveText(['Export song', 'Print song', 'Full screen']);
    await page.getByRole('menuitem', { name: 'Print song' }).click();
    await expect(page.getByRole('menu')).toBeHidden();
    expect(await page.evaluate(() => window.printCalls)).toBe(1);
  });
  await page.getByRole('button', { name: 'Larger text' }).click();
  await page.emulateMedia({ media: 'print' });

  const app = page.locator('#app');
  for (const hidden of [
    '.stage-bar', '.video-block', '[data-action="open-more"]', '[data-action="add-to-setlist"]',
    '.unreadable-chip', '.song-source', '.key-chip__arrow',
  ]) {
    await expect(app.locator(hidden).first(), hidden).toBeHidden();
  }
  await expect(page.getByRole('heading', { name: 'Printed Song' })).toBeVisible();
  await expect(app.locator('.song-header__artist')).toHaveText('Some Band');
  expect(await app.locator('.song-header__artist').evaluate((element) => getComputedStyle(element, '::after').content)).toContain('Key:');
  await expect(app.locator('.key-chip')).toBeVisible();
  await expect(app.locator('.key-chip')).toContainText('A');
  await expect(app.locator('.song-sheet')).toContainText('Chorus');

  expect(await style(page.locator('body'), 'backgroundColor')).toBe(WHITE);
  expect(await style(page.getByRole('heading', { name: 'Printed Song' }), 'color')).toBe(BLACK);
  const chord = app.locator('.chordpro-chord').first();
  expect(await style(chord, 'color')).toBe(BLACK);
  expect(await style(chord, 'fontWeight')).toBe('700');
  const sheet = app.locator('.song-sheet');
  expect(parseFloat(await style(sheet, 'fontSize'))).toBeCloseTo(40 / 3, 3); // 10 pt (13.33 px), whatever A+ set; browsers round it differently
  expect(await style(sheet, 'columnCount')).toBe('2');
  expect(await style(app.locator('.sheet-block').first(), 'breakInside')).toBe('avoid');
  const unreadable = app.locator('.unreadable-chord');
  expect(await style(unreadable, 'boxShadow')).toBe('none');
  expect(await style(unreadable, 'color')).toBe(BLACK);

  await test.step('full screen (T-157) does not change the print', async () => {
    const header = app.locator('.song-header');
    const printed = await header.evaluate((element) => {
      const { marginTop, paddingRight } = getComputedStyle(element);
      return { marginTop, paddingRight };
    });
    await page.emulateMedia({ media: 'screen' });
    await page.getByRole('button', { name: 'More' }).click();
    await page.getByRole('menuitem', { name: 'Full screen' }).click();
    await expect(app).toHaveClass(/stage--full/);
    await page.emulateMedia({ media: 'print' });
    await expect(app.locator('.full-screen-corner')).toBeHidden();
    expect(await style(header, 'marginTop')).toBe(printed.marginTop);
    expect(await style(header, 'paddingRight')).toBe(printed.paddingRight);
  });

  // Rule: another screen prints as it shows: the app does not change it.
  await page.goto('./#/');
  await expect(page.getByText('12 songs')).toBeVisible();
  await expect(page.getByRole('button', { name: 'More' })).toBeVisible();
  await expect(page.getByRole('navigation')).toBeVisible();
});
