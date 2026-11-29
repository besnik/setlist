// The Setlist screen (product spec setlists.md, Setlist): the back button, the
// setlist's name as the heading (it wraps, never shortened) with the number of its
// songs, then its songs in order — each row with its position, linked to the song's
// Song view — or an empty state. No tab bar. The rows show only the songs that exist
// (domain/setlists.js, setlistSongs), so positions and the count always agree. A pure
// view: state in, HTML out.

import { html } from '../html.js';
import { backButton } from '../components/back-button.js';
import { songRow } from '../components/song-row.js';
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
    ${songs.length === 0
      ? html`<p class="empty-state">No songs yet. Tap Add songs to choose some.</p>`
      : html`<ol class="song-list">${songs.map((song, index) => songRow(song, index + 1))}</ol>`}
  `;
}
