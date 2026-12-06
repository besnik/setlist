// The song on a stage screen (product spec songs.md, "Song view (M3)" and "Song
// format (M4)"; play-mode.md, Content): the song header (title, artist, key chip;
// the screen's More button at the right of them and its own actions below them, e.g.
// the More button and Add to setlist in the Song view), the sheet chosen by the
// song's format at the user's font size, and the quiet source line. Shared by the
// Song view and play mode. It trusts the `Song` type: the repository checked it when
// reading.
// Transpose (songs.md, T-098): the key chip is the button of the transpose panel,
// which opens below the artist and the key; the sheets show the chords moved by the
// song's transposition (domain/transpose.js; the stored text is never changed).

import { html } from '../html.js';
import { artistName } from './artist-name.js';
import { chordproSheet } from './chordpro-sheet.js';
import { transposeChip } from './key-chip.js';
import { plainSheet } from './plain-sheet.js';
import { transposePanel } from './transpose-panel.js';
import { songTransposition } from '../../domain/transpose.js';

/**
 * @param {import('../../domain/songs.js').Song} song
 * @param {number} fontSize the sheet's font size in px (domain/font-size.js)
 * @param {{ more?: ReturnType<typeof html> | string, actions?: ReturnType<typeof html> | string, transpose?: TransposeState }} [extras]
 *   more: the More button, at the right of the title; actions: shown at the end of the
 *   header (neither in play mode); transpose: the state of the transpose panel (closed
 *   when not given)
 */
export function stageSong(song, fontSize, { more = '', actions = '', transpose = { open: false, failed: false } } = {}) {
  return html`
    <header class="song-header">
      <div class="song-header__top">
        <div class="song-header__text">
          <h1>${song.title}</h1>
          <div class="song-header__meta">
            <span class="song-header__artist">${artistName(song.artist)}</span>
            ${transposeChip(song, transpose.open)}
          </div>
        </div>
        ${more}
      </div>
      ${transpose.open ? transposePanel(song, transpose.failed) : ''}
      ${actions}
    </header>
    ${songSheet(song, fontSize)}
    ${sourceLine(song.source)}
  `;
}

/**
 * The transpose panel: open or closed, and whether the last tap failed to save.
 * @typedef {{ open: boolean, failed: boolean }} TransposeState
 */

/**
 * The sheet for the song's format, with the chords moved by its transposition.
 * @param {import('../../domain/songs.js').Song} song
 * @param {number} fontSize
 */
function songSheet(song, fontSize) {
  const transposition = songTransposition(song);
  return song.format === 'chordpro' ? chordproSheet(song.text, fontSize, transposition) : plainSheet(song.text, fontSize, transposition);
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
