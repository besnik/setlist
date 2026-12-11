// Menu and the More menu (product spec import-export.md, "The More menu"; design
// guidelines, "Components (M8)", More button and Menu): a menu is a <dialog> that
// ui/menu.js opens beside its button, with one button per item (role menuitem; its
// value is what the menu resolves with). The More menu is opened by the round More
// button (⋯) at the right of a screen's heading; each screen gives its own items: the
// songbook's on the Songs and Setlists screens (each exports what it lists; import on
// both, the backup on the Songs screen only; Settings… and About Setlist last on both), the setlist's on the Setlist screen,
// the song's in the Song view. Next to it is an empty place for the messages of its
// items (ui/library-message.js renders a dialog there). One More menu per screen. Pure: the items in, HTML out.

import { html } from '../html.js';

/** @typedef {{ label: string, value: string }} MenuItem */

/** The ids of the More menu and of the place for its messages. */
export const MORE_MENU_ID = 'more-menu';
export const LIBRARY_MESSAGE_ID = 'library-message';

/** The items of the More menu of the Songs screen, in their order. @type {readonly MenuItem[]} */
export const SONGS_MENU_ITEMS = Object.freeze([
  { label: 'Import file…', value: 'import-file' },
  { label: 'Export songs…', value: 'export-songs' },
  { label: 'Back up everything', value: 'back-up' },
  { label: 'Settings…', value: 'settings' },
  { label: 'About Setlist', value: 'about' },
]);

/** The items of the More menu of the Setlists screen, in their order. @type {readonly MenuItem[]} */
export const SETLISTS_MENU_ITEMS = Object.freeze([
  { label: 'Import file…', value: 'import-file' },
  { label: 'Export setlists…', value: 'export-setlists' },
  { label: 'Settings…', value: 'settings' },
  { label: 'About Setlist', value: 'about' },
]);

/** The items of the More menu of the Setlist screen. @type {readonly MenuItem[]} */
export const SETLIST_MENU_ITEMS = Object.freeze([{ label: 'Export setlist', value: 'export-setlist' }]);

/** The items of the More menu of the Song view. @type {readonly MenuItem[]} */
export const SONG_MENU_ITEMS = Object.freeze([
  { label: 'Export song', value: 'export-song' },
  { label: 'Print song', value: 'print-song' },
]);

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
function menuItem({ label, value }, focused) {
  return html`<button class="menu__item" type="button" role="menuitem" value="${value}" data-menu-item ${focused && 'autofocus'}>${label}</button>`;
}

/** The More button, at the right of a screen's heading; it opens the More menu (moreMenu). */
export function moreButton() {
  return html`<button class="more-button" type="button" data-action="open-more" aria-label="More" title="More"
    aria-haspopup="menu" aria-expanded="false" aria-controls="${MORE_MENU_ID}">${MORE_ICON}</button>`;
}

/**
 * The More menu with the screen's items and the place for its messages, anywhere in
 * the screen (they float above it).
 * @param {readonly MenuItem[]} items
 */
export function moreMenu(items) {
  return html`${menu({ id: MORE_MENU_ID, label: 'More', items })}
<div id="${LIBRARY_MESSAGE_ID}"></div>`;
}
