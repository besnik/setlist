// Menu and the More menu (product spec import-export.md, "The More menu"; design
// guidelines, "Components (M8)", More button and Menu): a menu is a <dialog> that
// ui/menu.js opens beside its button, with one button per item (role menuitem; its
// value is what the menu resolves with). The More menu is opened by the round More
// button (⋯) at the right of a screen's heading; each screen gives its own items: the
// songbook's on the Songs and Setlists screens (each exports what it lists; import on
// both, the backup on the Songs screen only; Settings and About Setlist last on both), only Settings and About Setlist on the
// Band screen, the setlist's on the Setlist screen,
// the song's in the Song view. Next to it is an empty place for the messages of its
// items (ui/library-message.js renders a dialog there). One More menu per screen. Pure: the items in, HTML out.

import { html } from '../html.js';
import { LIVE_SIGNAL_PATH } from './live-signal.js';
import { t } from '../texts.js';

/**
 * @typedef {'import' | 'export' | 'backup' | 'settings' | 'info' | 'print' | 'full-screen' | 'live'} MenuIcon
 * @typedef {{ label: () => string, value: string, icon: MenuIcon, dividerBefore?: boolean }} MenuItem
 *   label: a function, so it is in the language shown when the menu is drawn; icon: the
 *   picture before the label (ICONS); dividerBefore: a line above the item, between the
 *   groups of a menu
 */

/** The ids of the More menu and of the place for its messages. */
export const MORE_MENU_ID = 'more-menu';
export const LIBRARY_MESSAGE_ID = 'library-message';

/** The app's own screens, last in the More menu of every screen with the tab bar. */
const SETTINGS_ITEM = /** @type {const} */ ({ label: () => t('menu.settings'), value: 'settings', icon: 'settings' });
const ABOUT_ITEM = /** @type {const} */ ({ label: () => t('menu.about'), value: 'about', icon: 'info' });

/** The items of the More menu of the Songs screen, in their order. @type {readonly MenuItem[]} */
export const SONGS_MENU_ITEMS = Object.freeze([
  { label: () => t('menu.importFile'), value: 'import-file', icon: 'import' },
  { label: () => t('menu.exportSongs'), value: 'export-songs', icon: 'export' },
  { label: () => t('menu.backUp'), value: 'back-up', icon: 'backup' },
  { ...SETTINGS_ITEM, dividerBefore: true },
  ABOUT_ITEM,
]);

/** The items of the More menu of the Setlists screen, in their order. @type {readonly MenuItem[]} */
export const SETLISTS_MENU_ITEMS = Object.freeze([
  { label: () => t('menu.importFile'), value: 'import-file', icon: 'import' },
  { label: () => t('menu.exportSetlists'), value: 'export-setlists', icon: 'export' },
  { ...SETTINGS_ITEM, dividerBefore: true },
  ABOUT_ITEM,
]);

/** The items of the More menu of the Band screen, in their order. @type {readonly MenuItem[]} */
export const BAND_MENU_ITEMS = Object.freeze([SETTINGS_ITEM, ABOUT_ITEM]);

/**
 * The items of the More menu of the Setlist screen: Start live room for a setlist with
 * songs (live-room.md, Band tab).
 * @param {{ hasSongs: boolean }} setlist
 * @returns {MenuItem[]}
 */
export const setlistMenuItems = ({ hasSongs }) => [
  ...(hasSongs ? [/** @type {MenuItem} */ ({ label: () => t('menu.startLiveRoom'), value: 'start-live-room', icon: 'live' })] : []),
  { label: () => t('menu.exportSetlist'), value: 'export-setlist', icon: 'export' },
];

/** The items of the More menu of the Song view. @type {readonly MenuItem[]} */
export const SONG_MENU_ITEMS = Object.freeze([
  { label: () => t('menu.exportSong'), value: 'export-song', icon: 'export' },
  { label: () => t('menu.printSong'), value: 'print-song', icon: 'print' },
  { label: () => t('common.fullScreen'), value: 'full-screen', icon: 'full-screen' },
]);

// The pictures of the items: 20 px, drawn with a 2 px line in the muted color (a menu
// item's icon is the same on every screen), hidden from screen readers (the item has the name).
const ICONS = Object.freeze({
  import: 'M12 3v12m0 0l-4-4m4 4l4-4M4 17v3h16v-3',
  export: 'M12 15V3m0 0L8 7m4-4l4 4M4 17v3h16v-3',
  backup: 'M4 7h16v13H4zM2 4h20v3H2zM10 11h4',
  settings: 'M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1',
  info: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 11v6M12 7.5v.5',
  live: LIVE_SIGNAL_PATH,
  print: 'M7 9V3h10v6M7 17H4v-8h16v8h-3M7 14h10v7H7z',
  // The frame of four corners of the Full screen stage button (components/stage-button.js).
  'full-screen': 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
});

// Three dots: 20 px in the text color of the button, hidden from screen readers (the button has the name).
const MORE_ICON = html`<svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
  <circle cx="4" cy="10" r="1.75"/><circle cx="10" cy="10" r="1.75"/><circle cx="16" cy="10" r="1.75"/></svg>`;

/**
 * A menu: closed until ui/menu.js opens it. The first item gets the focus on open.
 * @param {{ id: string, label: string, items: readonly MenuItem[] }} menu
 *   id: unique in the page (the opening button names it); label: the menu's name
 */
export function menu({ id, label, items }) {
  return html`<dialog class="menu" id="${id}" aria-label="${label}">
  <div class="menu__items" role="menu" aria-label="${label}">${items.map((item, index) => menuItem(item, index === 0))}</div>
</dialog>`;
}

/** @param {MenuItem} item @param {boolean} focused */
function menuItem({ label, value, icon, dividerBefore }, focused) {
  return html`${dividerBefore && html`<div class="menu__divider" role="separator"></div>`}<button class="menu__item" type="button" role="menuitem" value="${value}" data-menu-item ${focused && 'autofocus'}><svg class="menu__icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICONS[icon]}"/></svg><span class="menu__label">${label()}</span></button>`;
}

/** The More button, at the right of a screen's heading; it opens the More menu (moreMenu). */
export function moreButton() {
  return html`<button class="more-button" type="button" data-action="open-more" aria-label="${t('menu.more')}" title="${t('menu.more')}"
    aria-haspopup="menu" aria-expanded="false" aria-controls="${MORE_MENU_ID}">${MORE_ICON}</button>`;
}

/**
 * The More menu with the screen's items and the place for its messages, anywhere in
 * the screen (they float above it).
 * @param {readonly MenuItem[]} items
 */
export function moreMenu(items) {
  return html`${menu({ id: MORE_MENU_ID, label: t('menu.more'), items })}
<div id="${LIBRARY_MESSAGE_ID}"></div>`;
}
