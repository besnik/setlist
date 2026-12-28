// Menu (design guidelines, "Components (M008)"; product spec import-export.md, The More
// menu): the pure markup of a menu and of the More button, and where the keys move
// the focus (ui/menu.js).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  BAND_MENU_ITEMS, SONGS_MENU_ITEMS, SETLISTS_MENU_ITEMS, MORE_MENU_ID, SONG_MENU_ITEMS, menu, moreButton, moreMenu, setlistMenuItems,
} from '../../../app/src/ui/components/menu.js';
import { focusTarget } from '../../../app/src/ui/menu.js';

const ATTACK = '"><img src=x onerror=alert(1)>';

test('a menu is a named dialog with one menu item per item, the first focused', () => {
  const markup = String(menu({ id: 'm', label: 'More', items: [{ label: () => 'One', value: 'one', icon: 'export' }, { label: () => 'Two', value: 'two', icon: 'print' }] }));
  assert.match(markup, /^<dialog class="menu" id="m" aria-label="More">/);
  assert.match(markup, /<div class="menu__items" role="menu" aria-label="More">/);
  assert.deepEqual(markup.match(/<button[^>]*>/g), [
    '<button class="menu__item" type="button" role="menuitem" value="one" data-menu-item autofocus>',
    '<button class="menu__item" type="button" role="menuitem" value="two" data-menu-item >',
  ]);
  assert.deepEqual([...markup.matchAll(/<span class="menu__label">([^<]*)</g)].map((m) => m[1]), ['One', 'Two']);
});

test('a menu escapes its texts', () => {
  const markup = String(menu({ id: 'm', label: ATTACK, items: [{ label: () => ATTACK, value: ATTACK, icon: 'info' }] }));
  assert.doesNotMatch(markup, /<img/);
});

const itemsOf = (markup) => [...markup.matchAll(/value="([^"]*)" data-menu-item[^>]*>.*?<span class="menu__label">([^<]*)</g)].map((m) => [m[1], m[2]]);

test('the More button opens the More menu, which starts with Import file on the list screens', () => {
  const button = String(moreButton());
  assert.match(button, /data-action="open-more"/);
  assert.match(button, /aria-label="More"/);
  assert.match(button, /aria-haspopup="menu" aria-expanded="false"/);
  assert.match(button, new RegExp(`aria-controls="${MORE_MENU_ID}"`));
  const parts = String(moreMenu(SONGS_MENU_ITEMS));
  assert.match(parts, new RegExp(`<dialog class="menu" id="${MORE_MENU_ID}"`));
  assert.match(parts, /value="import-file" data-menu-item autofocus><svg class="menu__icon"/);
  assert.deepEqual(itemsOf(parts), [
    ['import-file', 'Import file'], ['export-songs', 'Export songs'], ['back-up', 'Back up everything'], ['settings', 'Settings'], ['about', 'About Setlist'],
  ]);
});

// Rule (import-export.md, The More menu): each list screen exports what it lists.
test('the More menu of the Setlists screen offers Export setlists and no backup', () => {
  assert.deepEqual(itemsOf(String(moreMenu(SETLISTS_MENU_ITEMS))), [
    ['import-file', 'Import file'], ['export-setlists', 'Export setlists'], ['settings', 'Settings'], ['about', 'About Setlist'],
  ]);
});

// Rule (import-export.md, The More menu; T-297): the Band screen offers only the app's own screens.
test('the More menu of the Band screen offers Settings and About Setlist', () => {
  assert.deepEqual(itemsOf(String(moreMenu(BAND_MENU_ITEMS))), [['settings', 'Settings'], ['about', 'About Setlist']]);
});

const SETLIST_MENU_ITEMS = setlistMenuItems({ hasSongs: true });

// Rule (live-room.md, Start a room): a setlist with songs offers Start live room.
test('Start live room shows for a setlist with songs', () => {
  const valuesOf = (options) => setlistMenuItems(options).map(({ value }) => value);
  assert.deepEqual(valuesOf({ hasSongs: true }), ['start-live-room', 'export-setlist']);
  assert.deepEqual(valuesOf({ hasSongs: false }), ['export-setlist']);
});

// Rule (songs.md, Song view, Full screen; T-157): the Song view's menu has Full screen last.
test('the More menu of the Setlist screen and of the Song view has one export each', () => {
  assert.deepEqual(itemsOf(String(moreMenu(SETLIST_MENU_ITEMS))), [['start-live-room', 'Start live room'], ['export-setlist', 'Export setlist']]);
  assert.deepEqual(itemsOf(String(moreMenu(SONG_MENU_ITEMS))), [
    ['export-song', 'Export song'], ['print-song', 'Print song'], ['full-screen', 'Full screen'],
  ]);
});

test('the arrows move to the next and the previous item, from the ends round to the other end', () => {
  assert.equal(focusTarget('ArrowDown', 0, 3), 1);
  assert.equal(focusTarget('ArrowDown', 2, 3), 0);
  assert.equal(focusTarget('ArrowUp', 1, 3), 0);
  assert.equal(focusTarget('ArrowUp', 0, 3), 2);
  assert.equal(focusTarget('ArrowDown', -1, 3), 0);
  assert.equal(focusTarget('ArrowUp', -1, 3), 2);
});

test('Home and End move to the first and the last item; other keys move nothing', () => {
  assert.equal(focusTarget('Home', 2, 3), 0);
  assert.equal(focusTarget('End', 0, 3), 2);
  assert.equal(focusTarget('Enter', 0, 3), null);
  assert.equal(focusTarget('a', 0, 3), null);
  assert.equal(focusTarget('ArrowDown', -1, 0), null);
});

// Rule (import-export.md, The More menu): every item has an icon, the same for the same
// action on every screen, and a line divides the groups above Settings (CEO, 2026-12-15).
const iconsOf = (items) => String(moreMenu(items)).split('<button').slice(1).map((part) => part.match(/<path d="([^"]*)"/)[1]);
const dividersOf = (items) => String(moreMenu(items)).match(/<div class="menu__divider" role="separator"><\/div><button[^>]*value="([^"]*)"/g)?.length ?? 0;

test('every item has an icon, aria-hidden, and the same action has the same icon everywhere', () => {
  const all = [...SONGS_MENU_ITEMS, ...SETLISTS_MENU_ITEMS, ...SETLIST_MENU_ITEMS, ...SONG_MENU_ITEMS];
  for (const icons of [SONGS_MENU_ITEMS, SETLISTS_MENU_ITEMS, SETLIST_MENU_ITEMS, SONG_MENU_ITEMS]) {
    assert.equal(String(moreMenu(icons)).match(/<svg class="menu__icon"[^>]*aria-hidden="true"/g).length, icons.length);
  }
  const byIcon = new Map();
  for (const { icon, value } of all) byIcon.set(icon, new Set([...(byIcon.get(icon) ?? []), value.replace(/-(songs|setlists|setlist|song)$/, '')]));
  assert.deepEqual([...byIcon.keys()].sort(), ['backup', 'export', 'full-screen', 'import', 'info', 'live', 'print', 'settings']);
  assert.ok([...byIcon.values()].every((values) => values.size === 1), 'one icon per action');
  assert.equal(new Set(iconsOf(all)).size, 8);
});

test('Songs and Setlists menus have a divider before Settings; the one-group menus have none', () => {
  assert.equal(dividersOf(SONGS_MENU_ITEMS), 1);
  assert.equal(dividersOf(SETLISTS_MENU_ITEMS), 1);
  assert.match(String(moreMenu(SONGS_MENU_ITEMS)), /role="separator"><\/div><button[^>]*value="settings"/);
  assert.match(String(moreMenu(SETLISTS_MENU_ITEMS)), /role="separator"><\/div><button[^>]*value="settings"/);
  assert.equal(dividersOf(BAND_MENU_ITEMS), 0);
  assert.equal(dividersOf(SETLIST_MENU_ITEMS), 0);
  assert.equal(dividersOf(SONG_MENU_ITEMS), 0);
});
