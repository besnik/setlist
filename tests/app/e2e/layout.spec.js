// The layout sweep (docs/harness/testing.md, "Which kind of test"): every screen,
// dialog and panel once on a 320 px phone in every translated language, and the centered
// column on a wide screen.
// Rules (product specs, Screen sizes and the screens' UX self-checks): the page never
// scrolls sideways, touch targets are at least 44 px, no label of a button or tab is cut,
// a long name is shortened with an ellipsis where a screen shortens it, and the last row
// scrolls above a fixed bar.
// A screen's own e2e tests do not repeat these checks; a new screen is added here, its
// texts by their keys in the dictionary (`t`), so the sweep reads it in each language.

import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { LANGUAGES } from '../../../app/src/ui/texts/languages.js';
import { setLanguage, t } from '../../../app/src/ui/texts.js';
import { offerSlovak } from '../offer-slovak.js';
import { inStore } from '../stored.js';
import { expectNear, PIXEL_TOLERANCE } from '../pixels.js';

const TIME = '2026-12-01T10:00:00.000Z';
const times = { createdAt: TIME, updatedAt: TIME };
const LONG_NAME = 'A very long setlist name for the Friday gig at the old town square';
const SAMPLE_IDS = ['sample-amazing-grace', 'sample-greensleeves', 'sample-house-of-the-rising-sun', 'sample-when-the-saints'];
const SETLISTS = [
  { id: 'long', name: LONG_NAME, songIds: ['sample-house-of-the-rising-sun', 'sample-when-the-saints'], ...times },
  ...Array.from({ length: 8 }, (_, index) => ({ id: `set-${index}`, name: `${'Very long setlist name '.repeat(4)}${index}`, songIds: [], ...times })),
];
const song = (id, changes) => ({ id, title: `Song ${id}`, artist: 'Band', format: 'plain', notation: 'international', ...times, ...changes });
const SONGS = [
  // A transposed minor key: the Transpose panel with the longest result line.
  // A long private note: the folded note with its More button.
  song('minor', { key: 'Ebm', text: 'Ebm\nla', transpose: 3, privateNote: `${'W'.repeat(60)} ${'Capo 3 and slower. '.repeat(20)}` }),
  // H in the international notation: chords that cannot be transposed, with the panel.
  song('ambiguous', { key: 'E', text: 'E      H7\nAmazing grace\nE/H    A   H7\nhow sweet', transpose: 2 }),
];
const SAMPLE_SONGS = [...SAMPLE_IDS, 'sample-tancuj-tancuj-vykrucaj', 'sample-ticha-noc'];

const field = (page, label) => page.getByLabel(label, { exact: true });
const button = (page, name) => page.getByRole('button', { name, exact: true });
const moreButton = (page) => button(page, t('menu.more'));
const isShortened = (locator) => locator.evaluate((element) => element.scrollWidth > element.clientWidth);
const height = async (locator) => (await locator.boundingBox()).height;

// Layout is read with expect.poll: WebKit may still lay out right after a screen opens.
/** The text of `locator` is shortened with an ellipsis (or not, with `expected` false). */
const expectShortened = (locator, expected = true) => expect.poll(() => isShortened(locator)).toBe(expected);

/** The page does not scroll sideways. */
async function expectNoSidewaysScroll(page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, 'sideways scroll of the page').toBe(0);
}

/** Every visible button and link (in `scope`, or the whole page) is a 44 × 44 px target inside
 * the window; in a row that scrolls sideways (the tag filter, T-177), inside the row's box. */
async function expectTargets(page, scope = page.locator('body')) {
  const small = await scope.locator('button, a[href], [role="menuitem"]').evaluateAll((elements) => elements
    .filter((element) => element.getClientRects().length > 0 && getComputedStyle(element).visibility !== 'hidden')
    .map((element) => ({ element, box: element.getBoundingClientRect(), row: element.closest('.tag-filter')?.getBoundingClientRect() }))
    .filter(({ box, row }) => box.width < 43.5 || box.height < 43.5
      || (row ? box.top < row.top - 0.5 || box.bottom > row.bottom + 0.5 : box.left < -0.5 || box.right > window.innerWidth + 0.5))
    .map(({ element, box }) => `${element.textContent.trim() || element.getAttribute('aria-label')}: ${Math.round(box.width)} × ${Math.round(box.height)} at ${Math.round(box.left)}`));
  expect(small, 'touch targets smaller than 44 px or outside the window').toEqual([]);
}

/** No label of a button, link or tab (in `scope`, or the whole page) is wider than its box.
 * A name the user wrote may end with an ellipsis (the steps check where), a menu item not. */
async function expectWholeLabels(page, scope = page.locator('body')) {
  const cut = await scope.locator('button, a[href], [role="menuitem"]').evaluateAll((elements, tolerance) => elements
    .flatMap((element) => [element, ...element.querySelectorAll('*')])
    // An inline element has no width of its own (0); its parent is checked.
    .filter((element) => element.clientWidth > 0 && element.scrollWidth > element.clientWidth + tolerance
      && (getComputedStyle(element).textOverflow !== 'ellipsis' || element.closest('[role="menuitem"]')))
    .map((element) => `${element.textContent.trim()}: ${element.scrollWidth} in ${element.clientWidth}`), PIXEL_TOLERANCE);
  expect(cut, 'labels wider than their button').toEqual([]);
}

/** The focus outline of a field or button is not cut by a box around it that scrolls or
 * hides what overflows; up and down only at the ends of what scrolls (T-271). */
async function expectWholeFocusOutline(page) {
  const cut = await page.evaluate(() => {
    const focused = document.activeElement;
    if (!focused?.matches(':focus-visible')) return [];
    const { outlineStyle, outlineWidth, outlineOffset } = getComputedStyle(focused);
    if (outlineStyle === 'none') return [];
    const reach = parseFloat(outlineWidth) + parseFloat(outlineOffset) - 0.5; // half a pixel for rounding: the whole outline is 2 px
    const box = focused.getBoundingClientRect();
    const cutBy = [];
    for (let around = focused.parentElement; around && around !== document.body; around = around.parentElement) {
      if (getComputedStyle(around).overflowX === 'visible') continue;
      const edge = around.getBoundingClientRect();
      const [atTop, atEnd] = [around.scrollTop <= 0, around.scrollTop + around.clientHeight >= around.scrollHeight - 1];
      if (box.left - reach < edge.left || box.right + reach > edge.right
        || (atTop && box.top - reach < edge.top) || (atEnd && box.bottom + reach > edge.bottom)) cutBy.push(`${focused.id || focused.textContent.trim()} by ${around.className}`);
    }
    return cutBy;
  });
  expect(cut, 'focus outlines cut by a box around them').toEqual([]);
}

/** A screen's top bar, where it has one, stands at the very top of the window (T-244). */
async function expectBarAtTop(page) {
  const tops = await page.locator('#app > :is(.list-bar, .screen-bar)').evaluateAll((bars) => bars.map((bar) => bar.getBoundingClientRect().top));
  for (const top of tops) expectNear(top, 0, 'the top of the screen\'s bar');
}

/** The screen fits: no sideways scroll, its bar at the top, every target 44 px and inside the window, no label cut (retried while the screen settles). */
async function expectFits(page, scope) {
  await expect(async () => {
    await expectNoSidewaysScroll(page);
    await expectBarAtTop(page);
    await expectTargets(page, scope);
    await expectWholeLabels(page, scope);
    await expectWholeFocusOutline(page);
  }).toPass({ timeout: 3000 });
}

/** Scrolled to the end, the last of `items` is above the fixed `bar`. */
async function expectLastAboveBar(page, items, bar) {
  // Retried: a screen may still restore its scroll position after it opens.
  await expect(async () => {
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const last = await items.last().boundingBox();
    const barBox = await bar.boundingBox();
    expect(last.y + last.height, 'the last row above the bar').toBeLessThanOrEqual(barBox.y + 0.5);
  }).toPass({ timeout: 3000 });
}

/** A clipboard for the add form: readText gives a song, writeText keeps the AI prompt. */
async function fakeClipboard(page) {
  await page.addInitScript(() => {
    const clipboard = { readText: async () => '{title: Other song}\n\n[D]la la', writeText: async () => {} };
    Object.defineProperty(navigator, 'clipboard', { configurable: true, get: () => clipboard });
  });
}

/** Pastes a text into the empty field as a browser does: beforeinput, the text, input. */
async function paste(page, label, text) {
  await field(page, label).evaluate((element, text) => {
    element.focus();
    element.dispatchEvent(new InputEvent('beforeinput', { inputType: 'insertFromPaste', bubbles: true, cancelable: true }));
    element.value = text;
    element.dispatchEvent(new InputEvent('input', { inputType: 'insertFromPaste', bubbles: true }));
  }, text);
}

// The example of the ChordPro contract: the longest song the autofill knows.
async function contractExample() {
  const contract = await readFile(new URL('../../../docs/product/chordpro-contract.md', import.meta.url), 'utf8');
  return /## Example\s+```\n([\s\S]*?)```/.exec(contract)[1];
}

/** Opens every screen, dialog and panel in the language `t` speaks now. */
async function sweep(page) {
  await fakeClipboard(page);
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('./');
  await expect(page.getByText(t('common.songs', { count: 11 }))).toBeVisible();
  await inStore(page, 'setlists', 'put', SETLISTS);
  await inStore(page, 'songs', 'put', SONGS);
  // A room this device leads; the room's server is not here, so the leader stays offline.
  const LED_ROOM = {
    pin: '4821', name: 'W'.repeat(40), endsAt: '2100-01-01T10:00:00.000Z', leaderToken: 'test-token', songs: SONGS,
    setlist: { id: 'long', name: LONG_NAME, songIds: SONGS.map(({ id }) => id), ...times },
  };
  await inStore(page, 'rooms', 'put', [LED_ROOM]);
  const GUEST = {
    id: 'guest', roomName: 'W'.repeat(40), receivedAt: TIME, songs: SONGS,
    setlist: { id: 'long', name: LONG_NAME, songIds: SONGS.map(({ id }) => id), ...times },
  };
  await inStore(page, 'guest', 'put', [GUEST]);

  await test.step('Songs: a long title is shortened on one line; the More menu', async () => {
    await page.goto('./');
    const title = page.locator('.song-row__title', { hasText: 'When the Saints' });
    await expect(title).toBeVisible();
    await expectShortened(title);
    await expect.poll(() => height(title), 'one line').toBeLessThan(30);
    await expectFits(page);
    await moreButton(page).click();
    await expect(page.getByRole('menuitem', { name: t('menu.settings') })).toBeVisible();
    await expectFits(page);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('menuitem', { name: t('menu.settings') })).toBeHidden();
  });

  await test.step('Setlists and the tab bar: long names shortened, the last row above the bar', async () => {
    await page.goto('./#/setlists');
    const rows = page.locator('.setlist-row');
    await expect(rows).toHaveCount(SETLISTS.length + 2);
    await expectShortened(rows.filter({ hasText: 'Very long' }).first().locator('.setlist-row__name'));
    // A setlist with songs: the long name shortened beside its Play button (T-152).
    const played = rows.filter({ has: page.locator('.setlist-row__play') });
    await expect(played).toHaveCount(3);
    await expectShortened(played.filter({ hasText: LONG_NAME.slice(0, 20) }).locator('.setlist-row__name'));
    await expect(played.first().locator('.setlist-row__play')).toBeInViewport({ ratio: 1 });
    await expectFits(page);
    await expectLastAboveBar(page, rows, page.getByRole('navigation', { name: t('tabs.label') }));
    await button(page, t('setlists.new')).click();
    await expect(page.getByRole('dialog').getByRole('textbox')).toBeFocused();
    await expectFits(page);
    await page.keyboard.press('Escape');
  });

  await test.step('Band: the Live room card with a led room and a guest setlist (their long names shortened) above the bar, and the three tabs', async () => {
    await page.goto('./#/band');
    await expect(page.getByRole('heading', { name: t('liveRoom.title') })).toBeVisible();
    await expect(page.locator('.tab-bar__tab')).toHaveCount(3);
    await expect(page.locator('.band-room__name')).toHaveCount(2);
    for (const name of await page.locator('.band-room__name').all()) await expectShortened(name);
    await expectFits(page);
    await expectLastAboveBar(page, page.locator('.band-card'), page.getByRole('navigation', { name: t('tabs.label') }));
  });

  await test.step('In no room: the offline line; Join a room: the form with its longest line; the room after it', async () => {
    await page.goto('./#/join');
    await expect(page.getByText(t('joinRoom.leads'))).toBeVisible();
    await inStore(page, 'rooms', 'clear');
    await page.goto('./#/band');
    await page.context().setOffline(true);
    await expect(page.getByRole('status').getByText(t('room.offline'))).toBeVisible();
    await expectFits(page);
    await expectLastAboveBar(page, page.locator('.band-card'), page.getByRole('navigation', { name: t('tabs.label') }));
    await page.context().setOffline(false);
    await expect(page.getByText(t('room.offline'))).toBeHidden();
    await page.goto('./#/join');
    await page.getByRole('button', { name: t('joinRoom.join'), exact: true }).click();
    await expect(page.getByText(t('error.nicknameMissing'))).toBeVisible();
    await expectFits(page);
    await expect(page.getByRole('button', { name: t('joinRoom.join'), exact: true })).toBeInViewport({ ratio: 1 });
    await inStore(page, 'rooms', 'put', [LED_ROOM]);
    // In a room: its long name on the Band card.
    await page.evaluate(() => localStorage.setItem('setlist.memberRoom', JSON.stringify({ pin: '5000', name: 'W'.repeat(40), memberId: 'm1', secret: 'test-secret', joinedAt: new Date().toISOString() })));
    await inStore(page, 'guest', 'put', [{ ...GUEST, receivedAt: new Date().toISOString() }]);
    await page.goto('./#/band');
    await expect(page.getByRole('button', { name: t('liveRoom.leave') })).toBeVisible();
    await expect(page.getByRole('link', { name: t('common.play'), exact: true })).toBeVisible();
    await expectFits(page);
    await page.goto('./#/join');
    await expect(page.getByRole('heading', { name: t('joinRoom.in') })).toBeVisible();
    await expectFits(page);
    await page.getByRole('button', { name: t('liveRoom.backToBand') }).click();
    await page.getByRole('button', { name: t('liveRoom.leave') }).click();
    await expectFits(page);
    await page.getByRole('button', { name: t('memberRoom.leave'), exact: true }).click();
  });

  await test.step('Start a room: the last setlist above the bar with its line; the room of the leader', async () => {
    await page.goto('./#/start-room');
    await expect(page.getByText(t('startRoom.leads', { room: LED_ROOM.name }))).toBeVisible();
    await expectFits(page);
    await inStore(page, 'rooms', 'clear');
    await page.goto('./#/band');
    await page.goto('./#/start-room');
    await expect(page.getByRole('radio')).toHaveCount(3);
    await page.context().setOffline(true);
    await expect(page.getByText(t('room.offline'))).toBeVisible();
    await expectFits(page);
    await expectLastAboveBar(page, page.locator('.start-room__list li'), page.locator('.action-bar'));
    await page.context().setOffline(false);
    await inStore(page, 'rooms', 'put', [LED_ROOM]);
    await page.goto('./#/room/4821');
    await expect(page.locator('.room-pin')).toHaveText('4821');
    await expectFits(page);
  });

  await test.step('Play mode of a room: the Room button in the bar and in full screen; the room panel with a long name', async () => {
    await page.getByRole('link', { name: t('common.play'), exact: true }).click();
    const room = page.locator('[data-action="open-room-panel"]:visible');
    await expect(room).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole('button', { name: t('stage.largerText') })).toBeInViewport({ ratio: 1 });
    await expectFits(page);
    await room.click();
    await expect(page.getByText(t('liveRoom.people'), { exact: true })).toBeVisible();
    await expect(page.getByRole('dialog').getByRole('button', { name: t('common.close') })).toBeInViewport({ ratio: 1 });
    await expectFits(page);
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: t('common.fullScreen') }).click();
    await expect(room).toBeInViewport({ ratio: 1 });
    await expectFits(page);
    await page.keyboard.press('Escape');
  });

  await test.step('Setlist: a long name wraps, the last row above the bar with Play', async () => {
    await page.goto('./#/setlist/long');
    const heading = page.getByRole('heading', { name: LONG_NAME });
    await expect(heading).toBeVisible();
    await expect.poll(() => height(heading), 'the name wraps onto several lines').toBeGreaterThan(60);
    await expectShortened(heading, false);
    await expectFits(page);
    await expectLastAboveBar(page, page.locator('.song-row'), page.locator('.setlist-bar'));
  });

  await test.step('Setlist left in the middle: Continue, the longer label, beside Add songs', async () => {
    await page.evaluate((songId) => localStorage.setItem('setlist.resume', JSON.stringify([{ setlistId: 'sample-setlist', songId, at: Date.now() }])), SAMPLE_IDS[2]);
    await page.goto('./#/setlist/sample-setlist');
    const next = page.getByRole('link', { name: t('common.continue'), exact: true });
    await expect(next).toBeVisible();
    await expectFits(page);
    // Both buttons stay in the column: Continue ends where the list above it ends.
    const right = async (locator) => { const box = await locator.boundingBox(); return box.x + box.width; };
    expectNear(await right(next), await right(page.locator('.song-list')), 'the right edge of Continue');
  });

  await test.step('Edit setlist: the name wraps, the count shown', async () => {
    await page.goto('./#/setlist/long/edit');
    await expect(page.locator('.edit-header__name')).toBeVisible();
    await expect.poll(() => height(page.locator('.edit-header__name')), 'wraps').toBeGreaterThan(30);
    await expect(page.locator('#edit-header-line .screen-header__count')).toBeInViewport({ ratio: 1 });
    await expectFits(page);
  });

  await test.step('Song picker: the name shortened, the last row above the bar', async () => {
    await page.goto('./#/setlist/long/add');
    await expect(page.locator('.picker-header__name')).toBeVisible();
    await expectShortened(page.locator('.picker-header__name'));
    await expect(page.locator('.picker-header__count')).toBeInViewport({ ratio: 1 });
    await expectFits(page);
    await expectLastAboveBar(page, page.locator('.checkbox-row'), page.locator('.action-bar'));
  });

  await test.step('Song view: the title wraps, the top bar stays while the text scrolls', async () => {
    await page.setViewportSize({ width: 320, height: 400 });
    await page.goto('./#/song/sample-house-of-the-rising-sun');
    await expect(page.locator('.song-header h1')).toBeVisible();
    await expect.poll(() => height(page.locator('.song-header h1')), 'the title wraps').toBeGreaterThan(40);
    await expectFits(page);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect.poll(() => page.evaluate(() => window.scrollY), 'the text scrolls').toBeGreaterThan(0);
    await expect(async () => expectNear((await page.locator('.stage-bar').boundingBox()).y, 0, 'top bar offset')).toPass({ timeout: 3000 });
    await page.setViewportSize({ width: 320, height: 640 });
  });

  await test.step('Add to setlist: the question with a long name shortened', async () => {
    await page.goto('./#/song/sample-greensleeves');
    await button(page, t('addToSetlist.title')).click();
    const question = page.getByRole('dialog', { name: t('addToSetlist.title') });
    await expect(question).toBeVisible();
    await expectShortened(question.locator('.checkbox-row__name').filter({ hasText: 'Very long' }).first());
    await expectFits(page, question);
    await page.keyboard.press('Escape');
    await expect(question).toBeHidden();
  });

  await test.step('Transpose panel: the result on one line', async () => {
    await page.goto('./#/song/minor');
    await page.locator('[data-action="toggle-transpose"]').click();
    const panel = page.getByRole('group', { name: t('transpose.title') });
    await expect(panel).toContainText('Ebm → F#m');
    await expect.poll(() => height(panel.locator('.transpose-panel__keys')), 'the result on one line').toBeLessThan(30);
    await expectFits(page);
  });

  await test.step("Chords that can't be transposed: the open panel", async () => {
    await page.goto('./#/song/ambiguous');
    await page.locator('[data-action="toggle-unreadable"]').click();
    await expect(page.getByRole('group', { name: t('unreadable.name') })).toBeVisible();
    await expectFits(page);
  });

  await test.step('Play mode: the next title shortened, the last line above the play bar', async () => {
    await page.goto(`./#/play/setlist/sample-setlist/${SAMPLE_IDS[2]}`);
    await expect(page.locator('.song-header h1')).toHaveText('House of the Rising Sun');
    await expectShortened(page.locator('.play-bar__next'));
    await expectFits(page);
    await expectLastAboveBar(page, page.locator('#play-song > *'), page.locator('.play-bar'));
  });

  await test.step('Settings: the Chords section; the dialog of the languages', async () => {
    await page.goto('./#/settings');
    await expect(page.getByRole('heading', { name: t('menu.settings') })).toBeVisible();
    const cut = await page.locator('.settings-choice__label').evaluateAll((labels) => labels.filter((label) => label.scrollWidth > label.clientWidth).length);
    expect(cut, 'labels cut off').toBe(0);
    await expectFits(page);
    // The Language section shows only where more languages than English are offered.
    if (await page.locator('#language-row').count() === 0) return;
    await page.locator('#language-row').click();
    const languages = page.getByRole('dialog', { name: t('settings.language') });
    await expect(languages).toBeVisible();
    await expectFits(page, languages);
    await languages.getByRole('button', { name: t('common.close') }).click();
  });

  await test.step('Export songs: the last row above the bar', async () => {
    await page.goto('./#/export');
    await expect(page.locator('.checkbox-row').first()).toBeVisible();
    await expectFits(page);
    await expectLastAboveBar(page, page.locator('.checkbox-row'), page.locator('.action-bar'));
  });

  await test.step('Export setlists: a long name shortened, the last row above the bar', async () => {
    await page.goto('./#/export-setlists');
    const rows = page.locator('.checkbox-row');
    await expect(rows.first()).toBeVisible();
    await expectShortened(rows.filter({ hasText: 'Very long' }).first().locator('.checkbox-row__name'));
    await expectFits(page);
    await expectLastAboveBar(page, rows, page.locator('.action-bar'));
  });

  await test.step('Song view at the largest text (32 px): every sample song wraps', async () => {
    await page.goto(`./#/song/${SAMPLE_IDS[0]}`);
    for (let step = 0; step < 8; step += 1) await button(page, t('stage.largerText')).click();
    await expect(page.locator('.song-sheet')).toHaveCSS('font-size', '32px');
    for (const id of SAMPLE_SONGS) {
      await page.goto(`./#/song/${id}`);
      await expect(page.locator('.song-sheet')).toBeVisible();
      await expect(() => expectNoSidewaysScroll(page)).toPass({ timeout: 3000 });
    }
  });

  await test.step('Edit song: the heading of the form is whole', async () => {
    await page.goto(`./#/song/${SAMPLE_IDS[0]}/edit`);
    await expect(page.locator('.form-bar__heading')).toBeVisible();
    await expectShortened(page.locator('.form-bar__heading'), false);
    await expectFits(page);
  });

  // Last: the form has unsaved changes, so leaving it would ask first.
  await test.step('New song: the start block, the AI prompt, a long line and a long title', async () => {
    await page.goto('./#/new');
    await expect(page.getByRole('heading', { name: t('songForm.new') })).toBeVisible();
    await expectFits(page);

    // Tags (T-178): the suggestions, then 10 tags with a 30-character one and wide letters wrap.
    const tags = page.getByRole('textbox', { name: t('common.tags') });
    await tags.click();
    await expect(page.getByRole('group', { name: t('tagField.suggested') })).toBeVisible();
    await expectFits(page);
    await tags.fill(`Slovak & Czech folk dance song,${'W'.repeat(30)},a,b,c,d,e,f,g,h,`);
    await expect(page.locator('.tag-field__chip')).toHaveCount(10);
    await expectFits(page);

    await button(page, t('aiPrompt.open')).click();
    const promptWindow = page.getByRole('dialog', { name: t('aiPrompt.title') });
    const prompt = promptWindow.getByRole('textbox', { name: t('aiPrompt.label') });
    expect(await prompt.evaluate((element) => ({ sideways: element.scrollWidth > element.clientWidth, scrolls: element.scrollHeight > element.clientHeight })))
      .toEqual({ sideways: false, scrolls: true });
    await expectFits(page, promptWindow);
    await promptWindow.getByRole('button', { name: t('common.close') }).click();

    await paste(page, t('songForm.text'), await contractExample());
    await expect(button(page, t('startBlock.undo'))).toBeVisible();
    await expectFits(page);

    await field(page, t('songForm.text')).fill(`${'G   C   D   '.repeat(20)}\nla`);
    await field(page, t('songForm.title')).fill('x'.repeat(300));
    await expect(button(page, t('startBlock.pasteAgain'))).toBeVisible();
    expect(await field(page, t('songForm.text')).evaluate((element) => element.scrollWidth > element.clientWidth), 'a long line scrolls inside the field').toBe(true);
    await expectFits(page);
    await button(page, t('common.save')).click();
    await expect(page.getByText(t('error.tooLong', { count: 300, max: 200 }))).toBeVisible();
    await expectFits(page);
  });
}

// One test per translated language (complete, so also before it is offered): the longer
// texts are what a narrow phone may not hold.
for (const { code, name, offered } of LANGUAGES.filter(({ complete }) => complete)) {
  test.describe(name, () => {
    // Automatic takes the browser's language. A blocked service worker: for offerSlovak.
    test.use({ locale: code, serviceWorkers: offered ? 'allow' : 'block' });

    test(`every screen fits a 320 px phone in ${name}`, async ({ page }) => {
      if (!offered) await offerSlovak(page);
      await setLanguage(code);
      await sweep(page);
    });
  });
}

// Rule (Screen sizes): on wide screens the content stays in one centered 720 px column.
test('a wide screen shows one centered column', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  for (const address of ['./', './#/song/sample-house-of-the-rising-sun']) {
    await page.goto(address);
    await expect(page.locator('#app h1').first()).toBeVisible();
    const box = await page.locator('#app').boundingBox();
    expectNear(box.width, 720, `${address}: column width`);
    expectNear(box.x, (1280 - 720) / 2, `${address}: column centered`);
  }
});
