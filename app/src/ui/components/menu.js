// Menu and the More menu (product spec import-export.md, "The More menu"; design
// guidelines, "Components (M8)", More button and Menu): a menu is a <dialog> that
// ui/menu.js opens beside its button, with one button per item (role menuitem; its
// value is what the menu resolves with). The More menu is opened by the round More
// button (⋯) in the page header of the Songs and Setlists screens and is the same on
// both; next to it is an empty place for the messages of its items
// (ui/library-actions.js renders a dialog there). Pure: the items in, HTML out.

import { html } from '../html.js';

/** @typedef {{ label: string, value: string }} MenuItem */

/** The ids of the More menu and of the place for its messages. */
export const MORE_MENU_ID = 'more-menu';
export const LIBRARY_MESSAGE_ID = 'library-message';

/**
 * The items of the More menu, in their order. Export songs… joins them with its task
 * (M8, T-075), so no item does nothing.
 * @type {readonly MenuItem[]}
 */
export const MORE_MENU_ITEMS = Object.freeze([
  { label: 'Import file…', value: 'import-file' },
  { label: 'Back up all', value: 'backup' },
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

/** The More button, for a page header; it opens the More menu (moreMenu). */
export function moreButton() {
  return html`<button class="more-button" type="button" data-action="open-more" aria-label="More" title="More"
    aria-haspopup="menu" aria-expanded="false" aria-controls="${MORE_MENU_ID}">${MORE_ICON}</button>`;
}

/** The More menu and the place for its messages, anywhere in the screen (they float above it). */
export function moreMenu() {
  return html`${menu({ id: MORE_MENU_ID, label: 'More', items: MORE_MENU_ITEMS })}
<div id="${LIBRARY_MESSAGE_ID}"></div>`;
}
