// Font size (product spec songs.md, "Song view (M003)", Font size, and the Song view
// screen UX): A− and A+ change the song text in steps of 2 px from 12 to 32 px, are
// disabled at the limits, and the size is kept across songs and a reload. A stored size
// that is not valid and a missing storage: unit/font-size.test.js.

import { test, expect } from '@playwright/test';

const smaller = (page) => page.getByRole('button', { name: 'Smaller text' });
const larger = (page) => page.getByRole('button', { name: 'Larger text' });
const sizeOf = (locator) => locator.evaluate((el) => getComputedStyle(el).fontSize);
const sheetSize = (page) => sizeOf(page.locator('.song-sheet'));

async function tap(button, times) {
  for (let i = 0; i < times; i += 1) await button.click();
}

// Rules: default 16 px; each tap 2 px; A− disabled at 12 px, A+ at 32 px; only the
// song text changes.
test('A− and A+ change the song text within 12–32 px', async ({ page }) => {
  await page.goto('./#/song/sample-house-of-the-rising-sun');
  expect(await sheetSize(page)).toBe('16px');
  await expect(smaller(page)).toHaveText('A−');
  const titleSize = await sizeOf(page.locator('.song-header h1'));
  const buttonSize = await sizeOf(larger(page));

  await larger(page).click();
  expect(await sheetSize(page)).toBe('18px');
  await tap(larger(page), 7);
  expect(await sheetSize(page)).toBe('32px');
  await expect(larger(page)).toBeDisabled();
  await expect(smaller(page)).toBeEnabled();
  await expect(larger(page)).toHaveCSS('opacity', '0.4');
  // A tap on a disabled button does nothing.
  await larger(page).click({ force: true });
  expect(await sheetSize(page)).toBe('32px');

  await tap(smaller(page), 10);
  expect(await sheetSize(page)).toBe('12px');
  await expect(smaller(page)).toBeDisabled();
  await expect(larger(page)).toBeEnabled();

  expect(await sizeOf(page.locator('.song-header h1'))).toBe(titleSize);
  expect(await sizeOf(larger(page))).toBe(buttonSize);

  // The size is the same for all songs and remembered across closing and a reload.
  await test.step('the font size is kept across songs and a reload', async () => {
    await page.getByRole('button', { name: 'Close' }).click();
    await page.getByRole('link', { name: /Greensleeves/ }).click();
    expect(await sheetSize(page)).toBe('12px');

    await page.reload();
    await expect(page.getByRole('heading', { name: 'Greensleeves' })).toBeVisible();
    expect(await sheetSize(page)).toBe('12px');
  });
});
