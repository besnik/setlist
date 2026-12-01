// The Setlists screen (product spec setlists.md, Setlists screen and Create;
// import-export.md, The More menu): page header with the setlist count, the Add
// button and the More button (its menu next to the header), then the list of setlists (the
// last changed first) or an empty state, the name question of a new setlist and the
// tab bar. Each row shows the name and the number of its songs that exist, and is a
// link to the setlist's screen. A pure view: state in, HTML out.

import { html } from '../html.js';
import { PLUS_ICON } from '../components/plus-icon.js';
import { SETLISTS_MENU_ITEMS, moreButton, moreMenu } from '../components/menu.js';
import { nameDialog } from '../components/name-dialog.js';
import { tabBar } from '../components/tab-bar.js';
import { setlistHash } from '../routes.js';
import { setlistCountLabel } from '../../domain/setlists.js';
import { songCountLabel } from '../../domain/songs.js';

/** The id of the New setlist question's dialog, so the screen can open it. */
export const NEW_SETLIST_DIALOG_ID = 'new-setlist-dialog';

/**
 * One row of the list: the setlist and the number of its songs that are shown.
 * @typedef {{ setlist: import('../../domain/setlists.js').Setlist, songCount: number }} SetlistRow
 */

/**
 * The whole screen.
 * @param {{ rows: SetlistRow[] }} state rows: in the order of the screen
 */
export function setlistsView({ rows }) {
  return html`
    <header class="page-header">
      <div class="page-header__text">
        <h1>Setlists</h1>
        <p class="page-header__count">${setlistCountLabel(rows.length)}</p>
      </div>
      <div class="page-header__actions">
        <button class="add-button" type="button" data-action="new-setlist" aria-label="New setlist" title="New setlist"
          aria-haspopup="dialog" aria-controls="${NEW_SETLIST_DIALOG_ID}">${PLUS_ICON}</button>
        ${moreButton()}
      </div>
    </header>
    ${moreMenu(SETLISTS_MENU_ITEMS)}
    <div id="setlist-list">${setlistList(rows)}</div>
    ${nameDialog({ id: NEW_SETLIST_DIALOG_ID, title: 'New setlist', confirm: { label: 'Create', value: 'create' } })}
    ${tabBar('setlists')}
  `;
}

/**
 * The list of setlists, or the empty state when there are none.
 * @param {SetlistRow[]} rows
 */
export function setlistList(rows) {
  if (rows.length === 0) return html`<p class="empty-state">No setlists yet. Tap + to add one.</p>`;
  return html`<ul class="setlist-list">${rows.map(setlistRow)}</ul>`;
}

/** @param {SetlistRow} row */
function setlistRow({ setlist, songCount }) {
  return html`
    <li>
      <a class="setlist-row" href="${setlistHash(setlist.id)}">
        <div class="setlist-row__name">${setlist.name}</div>
        <div class="setlist-row__count">${songCountLabel(songCount)}</div>
      </a>
    </li>
  `;
}
