// Export songs (product spec import-export.md, "Export songs" and "Export songs
// screen"): the failure message after an Export that could not read the songs, the
// heading "Export songs", the number of checked songs below it, the search field, then
// the whole library as checkbox rows in the card list — title, artist and key chip,
// none checked when it opens (T-160) — or an empty state, and the bottom action bar with Cancel and Export
// (disabled while no song is checked). No tab bar, no back button. The count, the
// list and the message sit in their own elements, so the screen renders only them
// again and the search field keeps its focus.
// It looks like the setlist's song picker but shares no code with it (CEO,
// 2026-11-30): the two screens may change apart. A pure view: state in, HTML out.

import { html } from '../html.js';
import { DEFAULT_CHORD_NOTATION, shownKey } from '../../domain/chord-notation.js';
import { actionBar } from '../components/action-bar.js';
import { artistName } from '../components/artist-name.js';
import { checkboxRow } from '../components/checkbox-row.js';
import { failureMessage } from '../components/failure-message.js';
import { keyChip } from '../components/key-chip.js';
import { searchField } from '../components/search-field.js';
import { t } from '../texts.js';

/** @typedef {import('../../domain/songs.js').Song} Song */

/**
 * @typedef {object} ExportSongsState
 * @property {Song[]} songs all songs, in list order
 * @property {Song[]} shown the songs that match the search, in list order
 * @property {Set<string>} checked the ids of the checked songs
 * @property {import('../../domain/chord-notation.js').ChordNotation} [notation] the Chord notation setting of the key chips; As written when not given
 */

/**
 * The whole screen; the search field starts empty.
 * @param {ExportSongsState} state
 */
export function exportSongsView({ songs, shown, checked, notation = DEFAULT_CHORD_NOTATION }) {
  return html`
    <div id="export-failure"></div>
    <header class="export-header">
      <h1>${t('menu.exportSongs')}</h1>
      <p class="export-header__count" id="export-count">${exportCount(checked.size)}</p>
    </header>
    ${searchField('')}
    <div id="export-song-list">${exportSongList(songs, shown, checked, notation)}</div>
    ${actionBar([
      { label: t('common.cancel'), action: 'cancel', variant: 'plain' },
      { label: t('export.export'), action: 'export', variant: 'accent', disabled: checked.size === 0 },
    ])}
  `;
}

/**
 * The line below the heading: the number of checked songs, e.g. "3 selected".
 * @param {number} count
 */
export function exportCount(count) {
  return t('common.selected', { count });
}

/**
 * The checkbox rows of the shown songs, or the empty state: "No songs yet." for an
 * empty library (also while a search text is typed), "No songs found." when no song
 * matches the search.
 * @param {Song[]} songs all songs
 * @param {Song[]} shown the songs that match the search
 * @param {Set<string>} checked the ids of the checked songs
 * @param {import('../../domain/chord-notation.js').ChordNotation} [notation] the Chord notation setting of the key chips; As written when not given
 */
export function exportSongList(songs, shown, checked, notation = DEFAULT_CHORD_NOTATION) {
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
 * The message at the top after an Export that wrote nothing (the songs could not be
 * read); nothing when `message` is null.
 * @param {string | null} message
 */
export function exportFailure(message) {
  return message ? failureMessage(message, 'export-failure') : html``;
}
