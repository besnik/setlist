// The song on a stage screen (product spec songs.md, "Song view (M3)" and "Song
// format (M4)"; play-mode.md, Content): the song header (title, artist, key chip),
// the sheet chosen by the song's format at the user's font size, and the quiet
// source line. Shared by the Song view and play mode. It trusts the `Song` type:
// the repository checked it when reading.

import { html } from '../html.js';
import { artistName } from './artist-name.js';
import { chordproSheet } from './chordpro-sheet.js';
import { keyChip } from './key-chip.js';
import { plainSheet } from './plain-sheet.js';

/**
 * @param {import('../../domain/songs.js').Song} song
 * @param {number} fontSize the sheet's font size in px (domain/font-size.js)
 */
export function stageSong(song, fontSize) {
  return html`
    <header class="song-header">
      <h1>${song.title}</h1>
      <div class="song-header__meta">
        <span class="song-header__artist">${artistName(song.artist)}</span>
        ${keyChip(song.key)}
      </div>
    </header>
    ${songSheet(song, fontSize)}
    ${sourceLine(song.source)}
  `;
}

/**
 * The sheet for the song's format.
 * @param {import('../../domain/songs.js').Song} song
 * @param {number} fontSize
 */
function songSheet(song, fontSize) {
  return song.format === 'chordpro' ? chordproSheet(song.text, fontSize) : plainSheet(song.text, fontSize);
}

/**
 * The quiet source line at the end ("Source: akordy.sk"): plain text, never a link;
 * nothing for a missing or empty source; spaces around it are ignored.
 * @param {string | undefined} source
 */
function sourceLine(source) {
  const text = source?.trim() ?? '';
  return text ? html`<p class="song-source">Source: ${text}</p>` : '';
}
