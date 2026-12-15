// Full screen in play mode (product spec play-mode.md, Full screen; T-153), on a phone on
// its side: the Full screen toggle hides the stage top bar and the play bar, the corners
// show the position and Previous / Next; a tap on the song shows the bars for a moment,
// a second tap hides them; the keyboard in a hidden bar shows it; the choice stays on a
// move and after a reload, and turning it off brings the bars back. The Song view has no
// Full screen button. The stored value is unit-tested (play-full-screen-setting.test.js),
// the corners' markup in play-bar.test.js.

import { test, expect } from '@playwright/test';

test.use({ viewport: { width: 844, height: 390 } });

const PLAY = '#/play/setlist/sample-setlist/sample-greensleeves';
const fullScreen = (page) => page.getByRole('button', { name: 'Full screen' });
const corner = (page, which) => page.locator(`.play-corner${which === 'next' ? '.play-corner--next' : ':not(.play-corner--next)'}`);
const cornerPosition = (page) => page.locator('.play-corners__position');
const title = (page) => page.locator('.song-header h1');

// Whether a bar is inside the window (shown) or moved off it (hidden), once it has settled.
async function expectBars(page, shown) {
  await expect.poll(async () => {
    const top = await page.locator('.stage-bar').boundingBox();
    const bottom = await page.locator('.play-bar').boundingBox();
    return [top.y + top.height > 1, bottom.y < 390 - 1];
  }).toEqual([shown, shown]);
}

// Rules: the toggle hides both bars, the corners show; a tap on the song shows the bars,
// a second hides them at once, and they hide by themselves after 4 s; the corner buttons
// move; the choice stays on a move and after a reload; off brings the bars back.
test('full screen hides the bars, a tap brings them back, and the choice is remembered', async ({ page }) => {
  await page.goto(`./${PLAY}`);
  await expect(fullScreen(page)).toHaveAttribute('aria-pressed', 'false');
  await expect(cornerPosition(page)).toBeHidden();
  await expectBars(page, true);

  await fullScreen(page).click();
  await expectBars(page, false);
  await expect(cornerPosition(page)).toHaveText('2 / 4');
  await expect(corner(page, 'next')).toBeVisible();

  // A tap on the song text shows the bars, a second hides them at once.
  await page.locator('.song-sheet').click({ position: { x: 5, y: 5 } });
  await expectBars(page, true);
  await expect(cornerPosition(page)).toBeHidden();
  await expect(fullScreen(page)).toHaveAttribute('aria-pressed', 'true');
  await page.locator('.song-sheet').click({ position: { x: 5, y: 5 } });
  await expectBars(page, false);

  // Shown again, they hide by themselves.
  await page.locator('.song-sheet').click({ position: { x: 5, y: 5 } });
  await expectBars(page, true);
  await expect.poll(async () => (await page.locator('.stage-bar').boundingBox()).y < 0, { timeout: 7000 }).toBe(true);

  // The corner buttons move; full screen stays on the next song.
  await corner(page, 'next').click();
  await expect(title(page)).toHaveText('House of the Rising Sun');
  await expect(cornerPosition(page)).toHaveText('3 / 4');
  await corner(page, 'previous').click();
  await expect(title(page)).toHaveText('Greensleeves');
  await expectBars(page, false);

  // Remembered on the device.
  await page.reload();
  await expect(title(page)).toHaveText('Greensleeves');
  await expect(cornerPosition(page)).toBeVisible();
  await expectBars(page, false);

  // Off: the bars stay.
  await page.locator('.song-sheet').click({ position: { x: 5, y: 5 } });
  await expectBars(page, true);
  await fullScreen(page).click();
  await expect(fullScreen(page)).toHaveAttribute('aria-pressed', 'false');
  await expect(cornerPosition(page)).toBeHidden();
  await expectBars(page, true);
  await page.reload();
  await expect(title(page)).toHaveText('Greensleeves');
  await expect(cornerPosition(page)).toBeHidden();
});

// Rule: the keyboard focus in a hidden bar shows the bars; the keys still move.
test('in full screen the keyboard shows the bars and the arrow keys move', async ({ page }) => {
  await page.goto(`./${PLAY}`);
  await fullScreen(page).click();
  await page.locator('.song-sheet').click({ position: { x: 5, y: 5 } });
  await page.locator('.song-sheet').click({ position: { x: 5, y: 5 } });
  await expectBars(page, false);

  await page.keyboard.press('ArrowRight');
  await expect(title(page)).toHaveText('House of the Rising Sun');

  // Tab goes through the song (the key chip) into the play bar.
  const inBar = () => page.evaluate(() => Boolean(document.activeElement?.closest('.stage-bar, .play-bar')));
  for (let step = 0; step < 5 && !(await inBar()); step += 1) await page.keyboard.press('Tab');
  expect(await inBar()).toBe(true);
  await expectBars(page, true);
});

// Rule: only play mode has full screen: leaving it with full screen on (and bars shown or
// not) leaves nothing of it on the next screens.
test('the Song view has no Full screen button and no full-screen look', async ({ page }) => {
  await page.goto(`./${PLAY}`);
  await fullScreen(page).click();
  await expect(page.locator('#app')).toHaveClass(/play--full/);
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/#\/setlist\//);
  await expect(page.locator('#app')).not.toHaveClass(/play--/);
  await page.goto('./#/song/sample-greensleeves');
  await expect(title(page)).toHaveText('Greensleeves');
  await expect(page.locator('#app')).not.toHaveClass(/play--/);
  await expect(fullScreen(page)).toHaveCount(0);
  await expect(page.locator('.stage-bar')).toBeInViewport();
});
