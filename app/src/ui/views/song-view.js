// The Song view (product spec songs.md, "Song view screen (M3)"): a stage screen
// with a sticky top bar (close and Edit; A− and A+ for the font size) above the song
// header and the song sheet. The sheet is chosen by the song's format ("Song format
// (M4)"); its font size is the user's choice. A pure view: state in, HTML out. It
// trusts the `Song` type: the repository checked the song when reading it.

import { html } from '../html.js';
import { canGrowFontSize, canShrinkFontSize } from '../../domain/font-size.js';
import { artistName } from '../components/artist-name.js';
import { chordproSheet } from '../components/chordpro-sheet.js';
import { keyChip } from '../components/key-chip.js';
import { plainSheet } from '../components/plain-sheet.js';
import { CLOSE_ICON, EDIT_ICON, stageButton } from '../components/stage-button.js';
import { editSongHash } from '../routes.js';

/**
 * @param {import('../../domain/songs.js').Song} song
 * @param {number} fontSize the sheet's font size in px (domain/font-size.js)
 */
export function songView(song, fontSize) {
  return html`
    <div class="stage-bar">
      ${stageButton({ name: 'Close', action: 'close-song', content: CLOSE_ICON })}
      ${stageButton({ name: 'Edit song', href: editSongHash(song.id), content: EDIT_ICON })}
      <div class="stage-bar__end">${fontSizeButtons(fontSize)}</div>
    </div>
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
 * A− and A+, each disabled at its limit.
 * @param {number} fontSize
 */
function fontSizeButtons(fontSize) {
  return [
    stageButton({ name: 'Smaller text', action: 'smaller-text', content: 'A\u2212', disabled: !canShrinkFontSize(fontSize) }),
    stageButton({ name: 'Larger text', action: 'larger-text', content: 'A+', disabled: !canGrowFontSize(fontSize) }),
  ];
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

/**
 * The sheet for the song's format.
 * @param {import('../../domain/songs.js').Song} song
 * @param {number} fontSize
 */
function songSheet(song, fontSize) {
  return song.format === 'chordpro' ? chordproSheet(song.text, fontSize) : plainSheet(song.text, fontSize);
}
