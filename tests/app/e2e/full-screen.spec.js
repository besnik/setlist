// Full screen of the stage screens, on a phone on its side.
// Play mode (product spec play-mode.md, Full screen; T-153): the Full screen toggle hides
// the stage top bar and the play bar; the corners show the same toggle (on), the position
// and Previous / Next; nothing brings the bars back by itself (a tap on the song, a mouse
// move); the toggle or Escape turns it off; the choice stays on a move and after a reload;
// leaving play mode leaves nothing of it, and the Song view does not follow it.
// The Song view (songs.md, Song view, Full screen; T-157): the More menu's item turns it
// on, only the corner toggle shows; the toggle or Escape (after an open panel) turns it
// off with the focus on More; the choice is remembered apart from play mode's.
// The stored values are unit-tested (full-screen-setting.test.js), the markup in
// play-bar.test.js and song-view.test.js.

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
    await expect(cornerPosition(page)).toHaveText('2 / 5');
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
    await expect(cornerPosition(page)).toHaveText('3 / 5');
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

  await test.step('B closes play mode in one press, full screen stays on for the next song', async () => {
    await page.goto(`./${PLAY}`);
    await fullScreen(page).click();
    await expectFull(page, true);
    await page.keyboard.press('b');
    await expect(page).toHaveURL(/#\/setlist\//);
    await page.goto(`./${PLAY}`);
    await expectFull(page, true);
    await page.keyboard.press('Escape');
    await expectFull(page, false);
    await page.keyboard.press('Backspace');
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

  await test.step('leaving play mode leaves nothing of it; the Song view does not follow it', async () => {
    await fullScreen(page).click();
    await expectFull(page, true);
    await page.goBack(); // the browser's Back leaves play mode in full screen
    await expect(page.locator('#app')).not.toHaveClass(/stage--full/);
    await page.goto('./#/song/sample-greensleeves');
    await expect(title(page)).toHaveText('Greensleeves');
    await expect(fullScreen(page)).toHaveCount(0); // no toggle in the bar, the corner one hidden
    await expect(page.locator('.stage-bar')).toBeInViewport();
  });
});

const more = (page) => page.getByRole('button', { name: 'More' });

async function expectSongFull(page, on) {
  await expect(page.locator('.stage-bar')).toBeVisible({ visible: !on });
  await expect(fullScreen(page)).toHaveCount(on ? 1 : 0);
  if (on) await expect(fullScreen(page)).toHaveAttribute('aria-pressed', 'true');
}

test('the Song view has its own full screen, from the More menu', async ({ page }) => {
  await test.step('More → Full screen: the bar goes, only the corner toggle shows, focused', async () => {
    await page.goto('./#/song/sample-greensleeves');
    await expectSongFull(page, false);
    await more(page).click();
    await page.getByRole('menuitem', { name: 'Full screen' }).click();
    await expectSongFull(page, true);
    await expect(fullScreen(page)).toBeFocused();
    await expect(page.locator('.play-corners')).toHaveCount(0);
    // The header with the key chip and Add to setlist stays, one tap away.
    await expect(page.getByRole('button', { name: 'Add to setlist' })).toBeVisible();
  });

  await test.step('remembered after a reload and for the next song', async () => {
    await page.reload();
    await expect(title(page)).toHaveText('Greensleeves');
    await expectSongFull(page, true);
    await page.goto('./#/song/sample-house-of-the-rising-sun');
    await expect(title(page)).toHaveText('House of the Rising Sun');
    await expectSongFull(page, true);
  });

  await test.step('play mode stays off', async () => {
    await page.goto(`./${PLAY}`);
    await expectFull(page, false);
  });

  await test.step('Escape closes an open panel first, then leaves full screen, then the Song view', async () => {
    await page.goto('./');
    await page.getByRole('link', { name: /Greensleeves/ }).click();
    await expectSongFull(page, true);
    await page.locator('.song-header .key-chip').click();
    await expect(page.locator('.transpose-panel')).toBeVisible();
    await page.locator('.transpose-panel button').first().focus();
    await page.keyboard.press('Escape');
    await expect(page.locator('.transpose-panel')).toBeHidden();
    await expectSongFull(page, true);
    await page.keyboard.press('Escape');
    await expectSongFull(page, false);
    await expect(more(page)).toBeFocused();
    await expect(title(page)).toHaveText('Greensleeves');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('heading', { name: 'Songs' })).toBeVisible();
  });

  await test.step('the corner toggle turns it off, remembered after a reload', async () => {
    await page.goto('./#/song/sample-greensleeves');
    await expect(title(page)).toHaveText('Greensleeves'); // not the More button of the Songs screen
    await more(page).click();
    await page.getByRole('menuitem', { name: 'Full screen' }).click();
    await expectSongFull(page, true);
    await fullScreen(page).click();
    await expectSongFull(page, false);
    await expect(more(page)).toBeFocused();
    await page.reload();
    await expect(title(page)).toHaveText('Greensleeves');
    await expectSongFull(page, false);
  });
});
