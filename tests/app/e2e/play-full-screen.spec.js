// Full screen in play mode (product spec play-mode.md, Full screen; T-153), on a phone on
// its side: the Full screen toggle hides the stage top bar and the play bar, the corners
// show the position and Previous / Next; a tap on the song shows the bars for a moment,
// a second tap hides them; the keyboard in a hidden bar shows it; the choice stays on a
// move and after a reload, and turning it off brings the bars back. The Song view has no
// Full screen button. The stored value is unit-tested (play-full-screen-setting.test.js),
// the corners' markup in play-bar.test.js.

import { test, expect } from '@playwright/test';

// A touch screen: taps are touches; the mouse is used only in its own step.
test.use({ viewport: { width: 844, height: 390 }, hasTouch: true });

const PLAY = '#/play/setlist/sample-setlist/sample-greensleeves';
const fullScreen = (page) => page.getByRole('button', { name: 'Full screen' });
const corner = (page, which) => page.locator(`.play-corner${which === 'next' ? '.play-corner--next' : ':not(.play-corner--next)'}`);
const cornerPosition = (page) => page.locator('.play-corners__position');
const leave = (page) => page.locator('.play-corner-exit');
const title = (page) => page.locator('.song-header h1');

// Whether a bar is inside the window (shown) or moved off it (hidden), once it has settled.
async function expectBars(page, shown) {
  await expect.poll(async () => {
    const top = await page.locator('.stage-bar').boundingBox();
    const bottom = await page.locator('.play-bar').boundingBox();
    return [top.y + top.height > 1, bottom.y < 390 - 1];
  }).toEqual([shown, shown]);
}

// One flow (testing.md, one test per flow): the toggle hides both bars and the corners
// show; a tap on the song shows the bars, a second hides them at once, and they hide by
// themselves after 4 s; the corner buttons and the arrow keys move and full screen stays;
// the keyboard in a hidden bar shows it; the choice survives a reload; off brings the bars
// back; leaving play mode in full screen leaves nothing of it, and the Song view has no
// Full screen button; the corner button and Escape leave full screen; a moving mouse shows
// the bars.
test('full screen hides the bars, a tap brings them back, and the choice is remembered', async ({ page }) => {
  const tapSong = () => page.locator('.song-sheet').tap({ position: { x: 5, y: 5 } });

  await test.step('on: the bars hide, the corners show', async () => {
    await page.goto(`./${PLAY}`);
    await expect(fullScreen(page)).toHaveAttribute('aria-pressed', 'false');
    await expect(cornerPosition(page)).toBeHidden();
    await expectBars(page, true);
    await fullScreen(page).tap();
    await expectBars(page, false);
    await expect(cornerPosition(page)).toHaveText('2 / 4');
    await expect(corner(page, 'next')).toBeVisible();
    await expect(leave(page)).toBeVisible();
  });

  await test.step('a tap shows the bars, a second hides them, and they hide by themselves', async () => {
    await tapSong();
    await expectBars(page, true);
    await expect(cornerPosition(page)).toBeHidden();
    await expect(fullScreen(page)).toHaveAttribute('aria-pressed', 'true');
    await tapSong();
    await expectBars(page, false);
    await tapSong();
    await expectBars(page, true);
    await expect.poll(async () => (await page.locator('.stage-bar').boundingBox()).y < 0, { timeout: 7000 }).toBe(true);
  });

  await test.step('the corners and the keys move, full screen stays', async () => {
    await corner(page, 'next').tap();
    await expect(title(page)).toHaveText('House of the Rising Sun');
    await expect(cornerPosition(page)).toHaveText('3 / 4');
    await corner(page, 'previous').tap();
    await expect(title(page)).toHaveText('Greensleeves');
    await page.keyboard.press('ArrowRight');
    await expect(title(page)).toHaveText('House of the Rising Sun');
    await page.keyboard.press('ArrowLeft');
    await expect(title(page)).toHaveText('Greensleeves');
    await expectBars(page, false);
  });

  await test.step('the keyboard in a hidden bar shows it', async () => {
    // Tab goes through the song (the key chip) into the play bar.
    const inBar = () => page.evaluate(() => Boolean(document.activeElement?.closest('.stage-bar, .play-bar')));
    for (let step = 0; step < 5 && !(await inBar()); step += 1) await page.keyboard.press('Tab');
    expect(await inBar()).toBe(true);
    await expectBars(page, true);
  });

  await test.step('remembered after a reload', async () => {
    await page.reload();
    await expect(title(page)).toHaveText('Greensleeves');
    await expect(cornerPosition(page)).toBeVisible();
    await expectBars(page, false);
  });

  await test.step('Escape leaves full screen first, a second one closes play mode', async () => {
    await page.keyboard.press('Escape');
    await expect(fullScreen(page)).toHaveAttribute('aria-pressed', 'false');
    await expect(title(page)).toHaveText('Greensleeves');
    await expectBars(page, true);
    await page.keyboard.press('Escape');
    await expect(page).toHaveURL(/#\/setlist\//);
  });

  await test.step('leaving play mode leaves nothing of it; the Song view has no button', async () => {
    await page.goto(`./${PLAY}`);
    await fullScreen(page).tap();
    await page.locator('.song-sheet').tap({ position: { x: 5, y: 5 } });
    await page.getByRole('button', { name: 'Close' }).tap();
    await expect(page).toHaveURL(/#\/setlist\//);
    await expect(page.locator('#app')).not.toHaveClass(/play--/);
    await page.goto('./#/song/sample-greensleeves');
    await expect(title(page)).toHaveText('Greensleeves');
    await expect(fullScreen(page)).toHaveCount(0);
    await expect(page.locator('.stage-bar')).toBeInViewport();
  });

  await test.step('the corner button leaves full screen with one tap', async () => {
    await page.goto(`./${PLAY}`);
    await expectBars(page, false);
    await leave(page).tap();
    await expect(fullScreen(page)).toHaveAttribute('aria-pressed', 'false');
    await expect(cornerPosition(page)).toBeHidden();
    await expectBars(page, true);
    await page.reload();
    await expect(title(page)).toHaveText('Greensleeves');
    await expect(cornerPosition(page)).toBeHidden();
  });

  await test.step('with a mouse: moving shows the bars, the pressed toggle leaves', async () => {
    await fullScreen(page).tap();
    await expectBars(page, false);
    await page.mouse.move(400, 200);
    await page.mouse.move(450, 220);
    await expectBars(page, true);
    await page.mouse.click(450, 220); // a click on the song keeps the bars
    await expectBars(page, true);
    await fullScreen(page).click();
    await expect(fullScreen(page)).toHaveAttribute('aria-pressed', 'false');
    await expectBars(page, true);
  });
});
