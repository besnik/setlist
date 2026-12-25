// The Edit setlist screen (product spec setlists.md, Edit setlist; UX "Edit setlist
// screen", look from T-152): a sticky screen top bar (Back, the heading "Edit setlist",
// the Rename button), the failure message after a failed change, the setlist's name
// (it wraps) and the number of its songs, the songs in order in a card list — each row
// with its position, title, artist and the row buttons, not a link — or an empty state,
// then Delete setlist, and the questions. No tab bar; no Done or Cancel, as every change is saved
// at once. The rows show only the songs that exist
// (domain/setlists.js, setlistSongs), so positions and the count always agree.
// A pure view: state in, HTML out; the screen renders the parts again after a change
// (editHeaderLine, editSongList, editFailure).

import { html } from '../html.js';
import { artistName } from '../components/artist-name.js';
import { backButton } from '../components/back-button.js';
import { dialog } from '../components/dialog.js';
import { failureMessage } from '../components/failure-message.js';
import { nameDialog } from '../components/name-dialog.js';
import { moveButtons, removeButton } from '../components/row-buttons.js';
import { t } from '../texts.js';

/** The ids of the questions' dialogs, so the screen can open them. */
export const RENAME_DIALOG_ID = 'rename-setlist-dialog';
export const DELETE_SETLIST_DIALOG_ID = 'delete-setlist-dialog';

// The pencil of the Rename button: 20 px, 2 px stroke in the button's text color.
const PENCIL_ICON = html`<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor"
  stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 17h7M13.5 3.5a1.8 1.8 0 0 1 2.5 2.5L6 16l-3 1 1-3Z"/></svg>`;

/**
 * @typedef {object} SetlistEditState
 * @property {import('../../domain/setlists.js').Setlist} setlist as stored
 * @property {import('../../domain/songs.js').Song[]} songs the setlist's songs that exist, in its order
 * @property {boolean} failed the last change could not be saved
 */

/**
 * The whole screen.
 * @param {SetlistEditState} state
 */
export function setlistEditView({ setlist, songs, failed }) {
  return html`
    <div class="screen-bar">
      ${backButton(t('setlistEdit.back'))}
      <h1 class="screen-bar__title">${t('setlistEdit.title')}</h1>
      <button class="round-button" type="button" data-action="rename" aria-label="${t('setlistEdit.rename')}" title="${t('setlistEdit.rename')}"
        aria-haspopup="dialog" aria-controls="${RENAME_DIALOG_ID}">${PENCIL_ICON}</button>
    </div>
    <div id="edit-failure">${editFailure(failed)}</div>
    <div class="screen-header" id="edit-header-line">${editHeaderLine(setlist, songs)}</div>
    <div id="edit-song-list">${editSongList(songs)}</div>
    <div class="edit-actions">
      <button class="pill-button pill-button--danger-outline" type="button" data-action="delete-setlist"
        aria-haspopup="dialog" aria-controls="${DELETE_SETLIST_DIALOG_ID}">${t('setlistEdit.delete')}</button>
    </div>
    ${nameDialog({ id: RENAME_DIALOG_ID, title: t('setlistEdit.rename'), confirm: { label: t('common.save'), value: 'save' } })}
    <div id="delete-setlist-question">${deleteQuestion(setlist)}</div>
  `;
}

/**
 * The setlist's name (it wraps, never shortened) and the count below it.
 * @param {import('../../domain/setlists.js').Setlist} setlist
 * @param {unknown[]} songs
 */
export function editHeaderLine(setlist, songs) {
  return html`<p class="edit-header__name">${setlist.name}</p><p class="screen-header__count">${t('common.songs', { count: songs.length })}</p>`;
}

/**
 * The songs with their row buttons, or the empty state when there are none.
 * @param {import('../../domain/songs.js').Song[]} songs
 */
export function editSongList(songs) {
  if (songs.length === 0) return html`<p class="empty-state">${t('setlistEdit.noSongs')}</p>`;
  return html`<ol class="song-list card-list" data-digits="${String(songs.length).length}">${songs.map((song, index) => editRow(song, index, songs.length))}</ol>`;
}

/**
 * The failure message at the top of the screen after a failed change, or nothing.
 * @param {boolean} failed
 */
export function editFailure(failed) {
  return failed
    ? failureMessage(t('common.saveFailed'), 'edit-failure')
    : html``;
}

/**
 * The Delete setlist question; its title names the setlist as stored (it wraps).
 * @param {import('../../domain/setlists.js').Setlist} setlist
 */
export function deleteQuestion(setlist) {
  return dialog({
    id: DELETE_SETLIST_DIALOG_ID,
    title: t('setlistEdit.delete.question', { name: setlist.name }),
    content: html`<p>${t('setlistEdit.delete.text')}</p>`,
    buttons: [
      { label: t('common.cancel'), value: 'cancel' },
      { label: t('common.delete'), value: 'delete', variant: 'danger' },
    ],
  });
}

// One edit row: the song row's look with the position in front and the row buttons
// in place of the key; not a link. Title and artist on one line each.
function editRow(song, index, count) {
  return html`
    <li class="song-row song-row--edit">
      ${removeButton({ songId: song.id })}
      <span class="song-row__position">${index + 1}</span>
      <div class="song-row__text">
        <div class="song-row__title">${song.title}</div>
        <div class="song-row__artist">${artistName(song.artist)}</div>
      </div>
      ${moveButtons({ songId: song.id, first: index === 0, last: index === count - 1 })}
    </li>
  `;
}
