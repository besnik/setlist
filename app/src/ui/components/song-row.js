// Song row (design guidelines, "Song row"; product specs songs.md, "Song list", and
// setlists.md, Setlist): a song's title, artist and key chip in one row that links to
// its Song view, or to the address the screen gives (the Setlist screen: play mode at
// the song). Shared by the Songs screen and the Setlist screen, which puts the song's
// position in front. The key is shown in the chosen chord notation (songs.md, Chord
// notation, M10). While the Songs screen searches, the matched part of the title and
// the artist is marked (songs.md, Search, T-150). Pure: the song in, HTML out.

import { html } from '../html.js';
import { songHash } from '../routes.js';
import { artistName } from '../wording/artist-name.js';
import { keyChip } from './key-chip.js';
import { DEFAULT_CHORD_NOTATION, shownKey } from '../../domain/chord-notation.js';
import { EMPTY_QUERY, matchRange } from '../../domain/song-search.js';

/**
 * One list item with the row.
 * @param {import('../../domain/songs.js').Song} song
 * @param {{ position?: number, href?: string, marked?: boolean, query?: import('../../domain/song-search.js').SongQuery }} [options]
 *   position: the song's place in a setlist (1, 2, 3, …); none in the song list;
 *   href: where the row leads; the song's Song view by default;
 *   marked: the song the setlist is continued with (tinted, `aria-current="true"`); no by default;
 *   query: the search whose match is marked in the title and the artist; none by default
 * @param {import('../../domain/chord-notation.js').ChordNotation} [notation] the Chord notation setting; As written when not given
 */
export function songRow(song, { position, href = songHash(song.id), marked = false, query = EMPTY_QUERY } = {}, notation = DEFAULT_CHORD_NOTATION) {
  const content = html`
    ${position === undefined ? '' : html`<span class="song-row__position">${position}</span>`}
    <div class="song-row__text">
      <div class="song-row__title">${withMatch(song.title, query)}</div>
      <div class="song-row__artist">${song.artist ? withMatch(song.artist, query) : artistName(song.artist)}</div>
    </div>
    ${keyChip(shownKey(song, notation))}
  `;
  return marked
    ? html`<li><a class="song-row song-row--continue" href="${href}" aria-current="true">${content}</a></li>`
    : html`<li><a class="song-row" href="${href}">${content}</a></li>`;
}

/**
 * The text with the query's first match in a <mark>; the text alone when it does not match.
 * @param {string} text
 * @param {import('../../domain/song-search.js').SongQuery} query
 */
function withMatch(text, query) {
  const range = matchRange(text, query);
  if (!range) return text;
  return html`${text.slice(0, range.start)}<mark class="song-row__match">${text.slice(range.start, range.end)}</mark>${text.slice(range.end)}`;
}
