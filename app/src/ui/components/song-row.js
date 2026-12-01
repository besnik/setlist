// Song row (design guidelines, "Song row"; product specs songs.md, "Song list", and
// setlists.md, Setlist): a song's title, artist and key chip in one row that links to
// its Song view, or to the address the screen gives (the Setlist screen: play mode at
// the song). Shared by the Songs screen and the Setlist screen, which puts the song's
// position in front. Pure: the song in, HTML out.

import { html } from '../html.js';
import { songHash } from '../routes.js';
import { artistName } from './artist-name.js';
import { keyChip } from './key-chip.js';

/**
 * One list item with the row.
 * @param {import('../../domain/songs.js').Song} song
 * @param {{ position?: number, href?: string, marked?: boolean }} [options]
 *   position: the song's place in a setlist (1, 2, 3, …); none in the song list;
 *   href: where the row leads; the song's Song view by default;
 *   marked: the song the setlist is continued with (tinted, `aria-current="true"`); no by default
 */
export function songRow(song, { position, href = songHash(song.id), marked = false } = {}) {
  const content = html`
    ${position === undefined ? '' : html`<span class="song-row__position">${position}</span>`}
    <div class="song-row__text">
      <div class="song-row__title">${song.title}</div>
      <div class="song-row__artist">${artistName(song.artist)}</div>
    </div>
    ${keyChip(song.key)}
  `;
  return marked
    ? html`<li><a class="song-row song-row--continue" href="${href}" aria-current="true">${content}</a></li>`
    : html`<li><a class="song-row" href="${href}">${content}</a></li>`;
}
