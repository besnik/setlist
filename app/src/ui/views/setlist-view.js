// The Setlist screen (product spec setlists.md, Setlist): the back button, the
// setlist's name as the heading (it wraps, never shortened) with the number of its
// songs, the Edit button (a link to the Edit setlist screen), then its songs in
// order — each row with its position, linked to the song's Song view — or an empty
// state. No tab bar. The rows show only the songs that exist
// (domain/setlists.js, setlistSongs), so positions and the count always agree. A pure
// view: state in, HTML out.

import { html } from '../html.js';
import { PLUS_ICON } from '../components/plus-icon.js';
import { backButton } from '../components/back-button.js';
import { songRow } from '../components/song-row.js';
import { chooseSongsHash, editSetlistHash } from '../routes.js';
import { songCountLabel } from '../../domain/songs.js';

/**
 * The whole screen.
 * @param {{ setlist: import('../../domain/setlists.js').Setlist, songs: import('../../domain/songs.js').Song[] }} state
 *   songs: the setlist's songs that exist, in its order
 */
export function setlistView({ setlist, songs }) {
  return html`
    ${backButton('Back to setlists')}
    <header class="setlist-header">
      <h1 class="setlist-header__name">${setlist.name}</h1>
      <p class="setlist-header__count">${songCountLabel(songs.length)}</p>
    </header>
    <div class="setlist-actions">
      <a class="pill-button pill-button--accent" href="${chooseSongsHash(setlist.id)}">${PLUS_ICON}Add songs</a>
      <a class="pill-button pill-button--plain" href="${editSetlistHash(setlist.id)}">Edit</a>
    </div>
    ${songs.length === 0
      ? html`<p class="empty-state">No songs yet. Tap Add songs to choose some.</p>`
      : html`<ol class="song-list">${songs.map((song, index) => songRow(song, index + 1))}</ol>`}
  `;
}
