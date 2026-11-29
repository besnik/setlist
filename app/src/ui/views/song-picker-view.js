// The song picker (product spec setlists.md, Choose songs; UX "Song picker screen"):
// the failure message after a failed Done, the heading "Choose songs", the setlist's
// name and the number of checked songs on one line, the search field, then the whole
// library as checkbox rows — title, artist and key chip, the setlist's songs checked —
// or an empty state, and the bottom action bar with Cancel and Done. No tab bar, no
// back button. The header line, the list and the message sit in their own elements,
// so the screen renders only them again and the search field keeps its focus.
// A pure view: state in, HTML out.

import { html } from '../html.js';
import { actionBar } from '../components/action-bar.js';
import { artistName } from '../components/artist-name.js';
import { checkboxRow } from '../components/checkbox-row.js';
import { keyChip } from '../components/key-chip.js';
import { searchField } from '../components/search-field.js';

/** @typedef {import('../../domain/songs.js').Song} Song */

/**
 * @typedef {object} SongPickerState
 * @property {import('../../domain/setlists.js').Setlist} setlist as stored
 * @property {Song[]} songs all songs, in list order
 * @property {Song[]} shown the songs that match the search, in list order
 * @property {Set<string>} checked the ids of the checked songs
 */

/**
 * The whole screen; the search field starts empty.
 * @param {SongPickerState} state
 */
export function songPickerView({ setlist, songs, shown, checked }) {
  return html`
    <div id="picker-failure"></div>
    <header class="picker-header">
      <h1>Choose songs</h1>
      <p class="picker-header__line" id="picker-header-line">${pickerHeaderLine(setlist, checked.size)}</p>
    </header>
    ${searchField('')}
    <div id="picker-song-list">${pickerSongList(songs, shown, checked)}</div>
    ${actionBar([
      { label: 'Cancel', action: 'cancel', variant: 'plain' },
      { label: 'Done', action: 'done', variant: 'accent' },
    ])}
  `;
}

/**
 * The line below the heading: the name (shortened with an ellipsis) and the number of
 * checked songs (kept), e.g. "Friday gig · 3 selected".
 * @param {import('../../domain/setlists.js').Setlist} setlist
 * @param {number} count
 */
export function pickerHeaderLine(setlist, count) {
  return html`<span class="picker-header__name">${setlist.name}</span><span class="picker-header__count"> · ${count} selected</span>`;
}

/**
 * The checkbox rows of the shown songs, or the empty state: "No songs yet." for an
 * empty library (also while a search text is typed), "No songs found." when no song
 * matches the search.
 * @param {Song[]} songs all songs
 * @param {Song[]} shown the songs that match the search
 * @param {Set<string>} checked the ids of the checked songs
 */
export function pickerSongList(songs, shown, checked) {
  if (songs.length === 0) return html`<p class="empty-state">No songs yet.</p>`;
  if (shown.length === 0) return html`<p class="empty-state">No songs found.</p>`;
  return html`<ul class="song-list">${shown.map((song) => checkboxRow({
    action: 'toggle',
    item: song.id,
    checked: checked.has(song.id),
    content: html`
      <div class="song-row__text">
        <div class="song-row__title">${song.title}</div>
        <div class="song-row__artist">${artistName(song.artist)}</div>
      </div>
      ${keyChip(song.key)}
    `,
  }))}</ul>`;
}

/**
 * The message at the top after a Done that saved nothing: too many songs checked (the
 * domain's message), or the storage failed; nothing when `message` is null.
 * @param {string | null} message
 */
export function pickerFailure(message) {
  return message ? html`<p class="failure-message picker-failure" role="alert">${message}</p>` : html``;
}

/** The message of a Done that could not be saved. */
export const SAVE_FAILURE = "Could not save the change. The device's storage is full or not available.";
