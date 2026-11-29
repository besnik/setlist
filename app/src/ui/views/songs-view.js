// The Songs screen (product spec songs.md, "Song list", "Search" and "Manage songs
// (M5)", Add and Delete; setlists.md, Navigation): page header with the song count and
// the Play and Add buttons, the search field, then the list or an empty state, and the tab bar.
// The list sits in its own element, so typing re-renders only the list and the
// search field keeps its focus and cursor. The app version is filled in below the
// list once the service worker has answered. Each row is a link to the song's
// Song view (router.js). The Play button links to play mode of the list as shown (its
// first song, with the search text) and sits in its own element too, so it follows
// the list as the user types; no Play button while the shown list is empty (product
// spec play-mode.md, Start). A pure view: state in, HTML out.

import { html } from '../html.js';
import { NEW_SONG_HASH, playSongsHash } from '../routes.js';
import { PLAY_ICON } from '../components/play-icon.js';
import { searchField } from '../components/search-field.js';
import { songRow } from '../components/song-row.js';
import { PLUS_ICON } from '../components/plus-icon.js';
import { tabBar } from '../components/tab-bar.js';
import { songCountLabel } from '../../domain/songs.js';

/**
 * The whole screen.
 * @param {{ songs: import('../../domain/songs.js').Song[], shown: import('../../domain/songs.js').Song[], query: import('../../domain/song-search.js').SongQuery, version: string | null }} state
 *   songs: all songs (for the count); shown: the songs that match the query, in list order;
 *   version: the app version once known, else null
 */
export function songsView({ songs, shown, query, version }) {
  return html`
    <header class="page-header">
      <div class="page-header__text">
        <h1>Songs</h1>
        <p class="page-header__count">${songCountLabel(songs.length)}</p>
      </div>
      <div class="page-header__buttons">
        <span id="${SONGS_PLAY_ID}">${songsPlay(shown, query)}</span>
        <a class="add-button" href="${NEW_SONG_HASH}" aria-label="Add song" title="Add song">${PLUS_ICON}</a>
      </div>
    </header>
    ${searchField(query.text)}
    <div id="song-list">${songList(songs, shown)}</div>
    <div id="app-version">${version ? versionLine(version) : ''}</div>
    ${tabBar('songs')}
  `;
}

/** The id of the element around the Play button, which the screen renders again as the user types. */
export const SONGS_PLAY_ID = 'songs-play';

/**
 * The Play button: play mode of the shown songs from the first one; nothing when none is shown.
 * @param {import('../../domain/songs.js').Song[]} shown the songs that match the search, in list order
 * @param {import('../../domain/song-search.js').SongQuery} query
 */
export function songsPlay(shown, query) {
  if (shown.length === 0) return html``;
  return html`<a class="songs-play-button" href="${playSongsHash(shown[0].id, query.text)}" aria-label="Play songs"
    title="Play songs">${PLAY_ICON}</a>`;
}

/**
 * The version line below the list (product spec install-offline.md, "Updates").
 * @param {string} version
 */
export function versionLine(version) {
  return html`<p class="version-line">Version ${version}</p>`;
}

/**
 * The list of songs, or the empty state: "No songs yet" for an empty songbook (also
 * while a search text is typed), "No songs found." when no song matches the search.
 * @param {import('../../domain/songs.js').Song[]} songs all songs
 * @param {import('../../domain/songs.js').Song[]} shown the songs that match the search
 */
export function songList(songs, shown) {
  if (songs.length === 0) return html`<p class="empty-state">No songs yet. Tap + to add one.</p>`;
  if (shown.length === 0) return html`<p class="empty-state">No songs found.</p>`;
  return html`<ul class="song-list">${shown.map((song) => songRow(song))}</ul>`;
}
