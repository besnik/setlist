// The Songs screen (product spec songs.md, "Song list", "Search" and "Manage songs
// (M5)", Add and Delete): page header with the song count and the Add button, the search field,
// then the list or an empty state.
// The list sits in its own element, so typing re-renders only the list and the
// search field keeps its focus and cursor. The app version is filled in below the
// list once the service worker has answered. Each row is a link to the song's
// Song view (router.js). A pure view: state in, HTML out.

import { html } from '../html.js';
import { NEW_SONG_HASH, songHash } from '../routes.js';
import { artistName } from '../components/artist-name.js';
import { keyChip } from '../components/key-chip.js';
import { songCountLabel } from '../../domain/songs.js';

/**
 * The whole screen.
 * @param {{ songs: import('../../domain/songs.js').Song[], shown: import('../../domain/songs.js').Song[], query: string, version: string | null }} state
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
      <a class="add-button" href="${NEW_SONG_HASH}" aria-label="Add song" title="Add song">${PLUS_ICON}</a>
    </header>
    <input class="search-field" type="search" placeholder="Search title, artist, key"
      aria-label="Search songs" autocomplete="off" value="${query}" data-action="search">
    <div id="song-list">${songList(songs, shown)}</div>
    <div id="app-version">${version ? versionLine(version) : ''}</div>
  `;
}

// The plus of the Add button: a 20 px line icon in the button's text color.
const PLUS_ICON = html`<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor"
  stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M10 3v14M3 10h14"/></svg>`;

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
  return html`<ul class="song-list">${shown.map(songRow)}</ul>`;
}

/** @param {import('../../domain/songs.js').Song} song */
function songRow(song) {
  return html`
    <li>
      <a class="song-row" href="${songHash(song.id)}">
        <div class="song-row__text">
          <div class="song-row__title">${song.title}</div>
          <div class="song-row__artist">${artistName(song.artist)}</div>
        </div>
        ${keyChip(song.key)}
      </a>
    </li>
  `;
}
