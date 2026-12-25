// The Setlists screen (product spec setlists.md, Setlists screen and Create;
// import-export.md, The More menu): a sticky list top bar with the page header (the
// setlist count after the heading, the Add button and the More button, its menu next to
// the header), then the setlists as cards (the last changed first; T-152) or an empty
// state, the name question of a new setlist and the tab bar. Each card shows the name
// and the number of its songs that exist and is a link to the setlist's screen; a setlist
// with songs has a Play button at its right, a link to play mode where the setlist's Play
// pill leads (the first song, or the song to continue with). A pure view: state in, HTML out.

import { html } from '../html.js';
import { PLAY_ICON } from '../components/play-icon.js';
import { PLUS_ICON } from '../components/plus-icon.js';
import { SETLISTS_MENU_ITEMS, moreButton, moreMenu } from '../components/menu.js';
import { nameDialog } from '../components/name-dialog.js';
import { tabBar } from '../components/tab-bar.js';
import { playSetlistHash, setlistHash } from '../routes.js';
import { t } from '../texts.js';

/** The id of the New setlist question's dialog, so the screen can open it. */
export const NEW_SETLIST_DIALOG_ID = 'new-setlist-dialog';

/**
 * One row of the list: the setlist, the number of its songs that are shown, and the song
 * its Play button starts at (the first one, or the one to continue with; null when the
 * setlist has no songs), with `continued` true for the latter.
 * @typedef {{ setlist: import('../../domain/setlists.js').Setlist, songCount: number, playId?: string | null, continued?: boolean }} SetlistRow
 */

/**
 * The whole screen.
 * @param {{ rows: SetlistRow[] }} state rows: in the order of the screen
 */
export function setlistsView({ rows }) {
  return html`
    <div class="list-bar">
      <header class="page-header page-header--inline">
        <div class="page-header__text">
          <h1>${t('tabs.setlists')}</h1>
          <p class="page-header__count">${t('common.setlists', { count: rows.length })}</p>
        </div>
        <div class="page-header__actions">
          <button class="add-button" type="button" data-action="new-setlist" aria-label="${t('setlists.new')}" title="${t('setlists.new')}"
            aria-haspopup="dialog" aria-controls="${NEW_SETLIST_DIALOG_ID}">${PLUS_ICON}</button>
          ${moreButton()}
        </div>
      </header>
    </div>
    ${moreMenu(SETLISTS_MENU_ITEMS)}
    <div id="setlist-list">${setlistList(rows)}</div>
    ${nameDialog({ id: NEW_SETLIST_DIALOG_ID, title: t('setlists.new'), confirm: { label: t('setlists.create'), value: 'create' } })}
    ${tabBar('setlists')}
  `;
}

/**
 * The list of setlists, or the empty state when there are none.
 * @param {SetlistRow[]} rows
 */
export function setlistList(rows) {
  if (rows.length === 0) {
    return html`<div class="empty-state empty-state--actions">
      ${LIST_ICON}
      <p class="empty-state__title">${t('setlists.empty.title')}</p>
      <p class="empty-state__text">${t('setlists.empty.text')}</p>
      <div class="empty-state__buttons">
        <button class="pill-button pill-button--accent" type="button" data-action="new-setlist"
          aria-haspopup="dialog" aria-controls="${NEW_SETLIST_DIALOG_ID}">${t('setlists.new')}</button>
      </div>
    </div>`;
  }
  return html`<ul class="setlist-list">${rows.map(setlistRow)}</ul>`;
}

// The empty list's icon: the numbered list of the Setlists tab, 40 px (guidelines, Empty state).
const LIST_ICON = html`<svg class="empty-state__icon" width="40" height="40" viewBox="0 0 24 24" fill="none"
  stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 6h10M10 12h10M10 18h10M4 5l1.5-1v4M3.5 14.5c0-1 .7-1.5 1.5-1.5s1.5.5 1.5 1.3c0 1.2-3 2-3 3.7h3"/></svg>`;

/** @param {SetlistRow} row */
function setlistRow({ setlist, songCount, playId = null, continued = false }) {
  const play = continued ? t('setlists.continueSetlist', { name: setlist.name }) : t('setlists.playSetlist', { name: setlist.name });
  return html`
    <li class="setlist-row">
      <a class="setlist-row__open" href="${setlistHash(setlist.id)}">
        <div class="setlist-row__name">${setlist.name}</div>
        <div class="setlist-row__count">${t('common.songs', { count: songCount })}</div>
      </a>
      ${playId === null
        ? ''
        : html`<a class="setlist-row__play" href="${playSetlistHash(setlist.id, playId)}" aria-label="${play}" title="${play}">${PLAY_ICON}</a>`}
    </li>
  `;
}
