// Full screen in play mode (product spec play-mode.md, Full screen; T-153), on a phone on
// its side: the Full screen toggle hides the stage top bar and the play bar; the corners
// show the same toggle (on), the position and Previous / Next; nothing brings the bars
// back by itself (a tap on the song, a mouse move); the toggle or Escape turns it off; the
// choice stays on a move and after a reload; leaving play mode leaves nothing of it, and
// the Song view has no Full screen button. The stored value is unit-tested
// (play-full-screen-setting.test.js), the corners' markup in play-bar.test.js.

import { test, expect } from '@playwright/test';

test.use({ viewport: { width: 844, height: 390 } });

const PLAY = '#/play/setlist/sample-setlist/sample-greensleeves';
// The one Full screen toggle that shows: in the stage top bar when off, in the corner when on.
const fullScreen = (page) => page.getByRole('button', { name: 'Full screen' });
const next = (page) => page.getByRole('button', { name: 'Next song' });
const previous = (page) => page.getByRole('button', { name: 'Previous song' });
const cornerPosition = (page) => page.locator('.play-corners__position');
const title = (page) => page.locator('.song-header h1');

async function expectFull(page, on) {
  await expect(fullScreen(page)).toHaveAttribute('aria-pressed', String(on));
  await expect(page.locator('.stage-bar')).toBeVisible({ visible: !on });
  await expect(page.locator('.play-bar')).toBeVisible({ visible: !on });
  await expect(cornerPosition(page)).toBeVisible({ visible: on });
}

// One flow (testing.md, one test per flow).
test('full screen is turned on and off by hand and remembered', async ({ page }) => {
  await test.step('on: the bars go, the corners show', async () => {
    await page.goto(`./${PLAY}`);
    await expectFull(page, false);
    await fullScreen(page).click();
    await expectFull(page, true);
    await expect(cornerPosition(page)).toHaveText('2 / 4');
  });

  await test.step('a tap on the song or a mouse move does not bring the bars back', async () => {
    await page.locator('.song-sheet').click({ position: { x: 5, y: 5 } });
    await page.mouse.move(400, 200);
    await page.mouse.move(450, 220);
    await page.waitForTimeout(300);
    await expectFull(page, true);
  });

  await test.step('the corner buttons and the keys move, full screen stays', async () => {
    await next(page).click();
    await expect(title(page)).toHaveText('House of the Rising Sun');
    await expect(cornerPosition(page)).toHaveText('3 / 4');
    await previous(page).click();
    await expect(title(page)).toHaveText('Greensleeves');
    await page.keyboard.press('ArrowRight');
    await expect(title(page)).toHaveText('House of the Rising Sun');
    await page.keyboard.press('ArrowLeft');
    await expect(title(page)).toHaveText('Greensleeves');
    await expectFull(page, true);
  });

  await test.step('remembered after a reload', async () => {
    await page.reload();
    await expect(title(page)).toHaveText('Greensleeves');
    await expectFull(page, true);
  });

  await test.step('Escape turns it off first, a second one closes play mode', async () => {
    await page.keyboard.press('Escape');
    await expectFull(page, false);
    await expect(title(page)).toHaveText('Greensleeves');
    await page.keyboard.press('Escape');
    await expect(page).toHaveURL(/#\/setlist\//);
  });

  await test.step('the corner toggle turns it off, also after a reload', async () => {
    await page.goto(`./${PLAY}`);
    await expectFull(page, false);
    await fullScreen(page).click();
    await expectFull(page, true);
    await fullScreen(page).click();
    await expectFull(page, false);
    await page.reload();
    await expect(title(page)).toHaveText('Greensleeves');
    await expectFull(page, false);
  });

  await test.step('leaving play mode leaves nothing of it; the Song view has no button', async () => {
    await fullScreen(page).click();
    await expectFull(page, true);
    await page.goBack(); // the browser's Back leaves play mode in full screen
    await expect(page.locator('#app')).not.toHaveClass(/play--/);
    await page.goto('./#/song/sample-greensleeves');
    await expect(title(page)).toHaveText('Greensleeves');
    await expect(fullScreen(page)).toHaveCount(0);
    await expect(page.locator('.stage-bar')).toBeInViewport();
  });
});
