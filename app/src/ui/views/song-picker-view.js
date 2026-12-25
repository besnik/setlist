// The song picker (product spec setlists.md, Choose songs; UX "Song picker screen", look
// from T-152): a sticky list top bar with the heading "Choose songs", the setlist's
// name and the number of checked songs on one line, the search field and the row of
// tag chips (setlists.md, M203; components/tag-filter.js), all off; the failure
// message after a failed Done; then the whole library as checkbox rows in a card list —
// title, artist and key, the setlist's songs checked — or an empty state, and the bottom action bar with Cancel and Done. No tab bar, no
// back button. The header line, the list and the message sit in their own elements,
// so the screen renders only them again and the search field keeps its focus.
// A pure view: state in, HTML out.

import { html } from '../html.js';
import { DEFAULT_CHORD_NOTATION, shownKey } from '../../domain/chord-notation.js';
import { actionBar } from '../components/action-bar.js';
import { artistName } from '../components/artist-name.js';
import { checkboxRow } from '../components/checkbox-row.js';
import { failureMessage } from '../components/failure-message.js';
import { keyChip } from '../components/key-chip.js';
import { searchField } from '../components/search-field.js';
import { tagFilter } from '../components/tag-filter.js';
import { t } from '../texts.js';

/** @typedef {import('../../domain/songs.js').Song} Song */

/**
 * @typedef {object} SongPickerState
 * @property {import('../../domain/setlists.js').Setlist} setlist as stored
 * @property {Song[]} songs all songs, in list order
 * @property {Song[]} shown the songs that match the search, in list order
 * @property {readonly import('../../domain/song-tags.js').LibraryTag[]} [tags] the songbook's tags (libraryTags) for the filter row; none when not given
 * @property {Set<string>} checked the ids of the checked songs
 * @property {import('../../domain/chord-notation.js').ChordNotation} [notation] the Chord notation setting of the key chips; As written when not given
 */

/**
 * The whole screen; the search field starts empty and the tag filter off.
 * @param {SongPickerState} state
 */
export function songPickerView({ setlist, songs, shown, tags = [], checked, notation = DEFAULT_CHORD_NOTATION }) {
  return html`
    <div class="list-bar">
      <header class="picker-header">
        <h1>${t('songPicker.title')}</h1>
        <p class="picker-header__line" id="picker-header-line">${pickerHeaderLine(setlist, checked.size)}</p>
      </header>
      ${searchField('')}
      ${tagFilter(tags, '')}
    </div>
    <div id="picker-failure"></div>
    <div id="picker-song-list">${pickerSongList(songs, shown, checked, notation)}</div>
    ${actionBar([
      { label: t('common.cancel'), action: 'cancel', variant: 'plain' },
      { label: t('common.done'), action: 'done', variant: 'accent' },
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
  return html`<span class="picker-header__name">${setlist.name}</span><span class="picker-header__count"> · ${t('common.selected', { count })}</span>`;
}

/**
 * The checkbox rows of the shown songs, or the empty state: "No songs yet." for an
 * empty library (also while a search text is typed), "No songs found." when no song
 * matches the search (with the tag filter).
 * @param {Song[]} songs all songs
 * @param {Song[]} shown the songs that match the search
 * @param {Set<string>} checked the ids of the checked songs
 * @param {import('../../domain/chord-notation.js').ChordNotation} [notation] the Chord notation setting of the key chips; As written when not given
 */
export function pickerSongList(songs, shown, checked, notation = DEFAULT_CHORD_NOTATION) {
  if (songs.length === 0) return html`<p class="empty-state">${t('common.noSongs')}</p>`;
  if (shown.length === 0) return html`<p class="empty-state">${t('common.noSongsFound')}</p>`;
  return html`<ul class="song-list card-list">${shown.map((song) => checkboxRow({
    action: 'toggle',
    item: song.id,
    checked: checked.has(song.id),
    content: html`
      <div class="song-row__text">
        <div class="song-row__title">${song.title}</div>
        <div class="song-row__artist">${artistName(song.artist)}</div>
      </div>
      ${keyChip(shownKey(song, notation))}
    `,
  }))}</ul>`;
}

/**
 * The message at the top after a Done that saved nothing: too many songs checked (the
 * domain's message), or the storage failed; nothing when `message` is null.
 * @param {string | null} message
 */
export function pickerFailure(message) {
  return message ? failureMessage(message, 'picker-failure') : html``;
}

