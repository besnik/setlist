// The Edit setlist screen (product spec setlists.md, Edit setlist; UX "Edit setlist
// screen"): the failure message after a failed change, the header ("Edit setlist",
// the setlist's name and the number of its songs on one line, Done on the right),
// the songs in order — each row with its position, title, artist and the row buttons,
// not a link — or an empty state, then Rename and Delete setlist and their questions.
// No tab bar, no back button. The rows show only the songs that exist
// (domain/setlists.js, setlistSongs), so positions and the count always agree.
// A pure view: state in, HTML out; the screen renders the parts again after a change
// (editHeaderLine, editSongList, editFailure).

import { html } from '../html.js';
import { artistName } from '../components/artist-name.js';
import { dialog } from '../components/dialog.js';
import { nameDialog } from '../components/name-dialog.js';
import { rowButtons } from '../components/row-buttons.js';
import { songCountLabel } from '../../domain/songs.js';

/** The ids of the questions' dialogs, so the screen can open them. */
export const RENAME_DIALOG_ID = 'rename-setlist-dialog';
export const DELETE_SETLIST_DIALOG_ID = 'delete-setlist-dialog';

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
    <div id="edit-failure">${editFailure(failed)}</div>
    <header class="page-header edit-header">
      <div class="page-header__text">
        <h1>Edit setlist</h1>
        <p class="edit-header__line" id="edit-header-line">${editHeaderLine(setlist, songs)}</p>
      </div>
      <button class="pill-button pill-button--accent" type="button" data-action="done">Done</button>
    </header>
    <div id="edit-song-list">${editSongList(songs)}</div>
    <div class="edit-actions">
      <button class="pill-button pill-button--plain" type="button" data-action="rename"
        aria-haspopup="dialog" aria-controls="${RENAME_DIALOG_ID}">Rename</button>
      <button class="pill-button pill-button--danger-outline" type="button" data-action="delete-setlist"
        aria-haspopup="dialog" aria-controls="${DELETE_SETLIST_DIALOG_ID}">Delete setlist</button>
    </div>
    ${nameDialog({ id: RENAME_DIALOG_ID, title: 'Rename setlist', confirm: { label: 'Save', value: 'save' } })}
    <div id="delete-setlist-question">${deleteQuestion(setlist)}</div>
  `;
}

/**
 * The line below the heading: the name (shortened with an ellipsis) and the count (kept).
 * @param {import('../../domain/setlists.js').Setlist} setlist
 * @param {unknown[]} songs
 */
export function editHeaderLine(setlist, songs) {
  return html`<span class="edit-header__name">${setlist.name}</span><span class="edit-header__count"> · ${songCountLabel(songs.length)}</span>`;
}

/**
 * The songs with their row buttons, or the empty state when there are none.
 * @param {import('../../domain/songs.js').Song[]} songs
 */
export function editSongList(songs) {
  if (songs.length === 0) return html`<p class="empty-state">No songs in this setlist.</p>`;
  return html`<ol class="song-list">${songs.map((song, index) => editRow(song, index, songs.length))}</ol>`;
}

/**
 * The failure message at the top of the screen after a failed change, or nothing.
 * @param {boolean} failed
 */
export function editFailure(failed) {
  return failed
    ? html`<p class="failure-message edit-failure" role="alert">Could not save the change. The device's storage is full or not available.</p>`
    : html``;
}

/**
 * The Delete setlist question; its title names the setlist as stored (it wraps).
 * @param {import('../../domain/setlists.js').Setlist} setlist
 */
export function deleteQuestion(setlist) {
  return dialog({
    id: DELETE_SETLIST_DIALOG_ID,
    title: `Delete “${setlist.name}”?`,
    content: html`<p>The songs stay in your library.</p>`,
    buttons: [
      { label: 'Cancel', value: 'cancel' },
      { label: 'Delete', value: 'delete', variant: 'danger' },
    ],
  });
}

// One edit row: the song row's look with the position in front and the row buttons
// in place of the key chip; not a link. The title may wrap to two lines.
function editRow(song, index, count) {
  return html`
    <li class="song-row song-row--edit">
      <span class="song-row__position">${index + 1}</span>
      <div class="song-row__text">
        <div class="song-row__title">${song.title}</div>
        <div class="song-row__artist">${artistName(song.artist)}</div>
      </div>
      ${rowButtons({ songId: song.id, first: index === 0, last: index === count - 1 })}
    </li>
  `;
}
