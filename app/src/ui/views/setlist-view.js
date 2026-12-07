// The Setlist screen (product spec setlists.md, Setlist): the back button, the
// setlist's name as the heading (it wraps, never shortened) with the number of its
// songs and the More button at its right (its menu: Export setlist), the pills Play
// (first, accent; none when the setlist is empty; Continue, leading to the song the setlist
// was left at, when there is one), Add songs and Edit (links), then
// its songs in order — each row with its position, linked to play mode at that song —
// (that song's row marked) or an empty state. No tab bar. The rows show only the songs that exist
// (domain/setlists.js, setlistSongs), so positions and the count always agree. A pure
// view: state in, HTML out.

import { html } from '../html.js';
import { DEFAULT_CHORD_NOTATION } from '../../domain/chord-notation.js';
import { PLAY_ICON } from '../components/play-icon.js';
import { PLUS_ICON } from '../components/plus-icon.js';
import { backButton } from '../components/back-button.js';
import { SETLIST_MENU_ITEMS, moreButton, moreMenu } from '../components/menu.js';
import { songRow } from '../components/song-row.js';
import { chooseSongsHash, editSetlistHash, playSetlistHash } from '../routes.js';
import { songCountLabel } from '../../domain/songs.js';

/**
 * The whole screen.
 * @param {{ setlist: import('../../domain/setlists.js').Setlist, songs: import('../../domain/songs.js').Song[], continueId?: string | null, notation?: import('../../domain/chord-notation.js').ChordNotation }} state
 *   songs: the setlist's songs that exist, in its order;
 *   continueId: the song to continue with (domain/resume.js), none by default;
 *   notation: the Chord notation setting of the key chips (As written when not given)
 */
export function setlistView({ setlist, songs, continueId = null, notation = DEFAULT_CHORD_NOTATION }) {
  return html`
    ${backButton('Back to setlists')}
    <header class="setlist-header">
      <div class="setlist-header__text">
        <h1 class="setlist-header__name">${setlist.name}</h1>
        <p class="setlist-header__count">${songCountLabel(songs.length)}</p>
      </div>
      ${moreButton()}
    </header>
    <div class="setlist-actions">
      ${songs.length === 0
        ? ''
        : html`<a class="pill-button pill-button--accent" href="${playSetlistHash(setlist.id, continueId ?? songs[0].id)}">${PLAY_ICON}${continueId ? 'Continue' : 'Play'}</a>`}
      <a class="pill-button pill-button--plain" href="${chooseSongsHash(setlist.id)}">${PLUS_ICON}Add songs</a>
      <a class="pill-button pill-button--plain" href="${editSetlistHash(setlist.id)}">Edit</a>
    </div>
    ${songs.length === 0
      ? html`<a class="empty-state empty-state--action" href="${chooseSongsHash(setlist.id)}" tabindex="-1">No songs yet. Tap Add songs to choose some.</a>`
      : html`<ol class="song-list">${songs.map((song, index) => songRow(song, { position: index + 1, href: playSetlistHash(setlist.id, song.id), marked: song.id === continueId }, notation))}</ol>`}
    ${moreMenu(SETLIST_MENU_ITEMS)}
  `;
}
