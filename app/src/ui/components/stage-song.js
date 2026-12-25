// The song on a stage screen (product spec songs.md, "Song view (M3)" and "Song
// format (M4)"; play-mode.md, Content): the song header (the title, then one row of
// the artist, the key chip and the screen's own actions, e.g. Add to setlist in the
// Song view; T-151), the sheet chosen by the
// song's format at the user's font size, and the quiet source line. Shared by the
// Song view and play mode. It trusts the `Song` type: the repository checked it when
// reading.
// Transpose (songs.md, T-098): the key chip is the button of the transpose panel,
// which opens below the artist row; the sheets show the chords moved by the
// song's transposition (domain/transpose.js; the stored text is never changed).
// Chords the app cannot read (songs.md, T-101): the sheets mark them; in the Song view
// the warning chip follows the key chip and opens its panel (components/unreadable-panel.js).
// One header panel at a time: the header state names the open one.
// Chord notation (songs.md, M10): the sheet, the key chip and the transpose panel show
// the chords and the key as domain/chord-notation.js composes them (the transposition,
// then the chosen notation); the screen passes the setting. The unreadable chords
// panel lists the chords as written.
// Print (songs.md, Print a song): the artist carries the label of the key, which only
// styles/print.css shows.
// Private note (songs.md, T-232): below the artist row and its panels (components/song-note.js).

import { html } from '../html.js';
import { artistName } from '../wording/artist-name.js';
import { chordproSheet } from './chordpro-sheet.js';
import { transposeChip } from './key-chip.js';
import { plainSheet } from './plain-sheet.js';
import { songNote } from './song-note.js';
import { tagRow } from './tag-row.js';
import { transposePanel } from './transpose-panel.js';
import { unreadableChip, unreadablePanel } from './unreadable-panel.js';
import { DEFAULT_CHORD_NOTATION, chordDisplay } from '../../domain/chord-notation.js';
import { unreadableReport, unreadableTest } from '../../domain/unreadable-chords.js';
import { t } from '../texts.js';

/** The header with no panel open. */
export const CLOSED_HEADER = Object.freeze({ panel: null, failed: false });

/**
 * @param {import('../../domain/songs.js').Song} song
 * @param {number} fontSize the sheet's font size in px (domain/font-size.js)
 * @param {{ actions?: ReturnType<typeof html> | string, header?: HeaderState, warning?: boolean, tags?: boolean, notation?: ChordNotation }} [extras]
 *   actions: shown at the end of the artist row (none in play mode); header: which panel is open (none when not given);
 *   warning: the warning chip and its panel are shown (the Song view, not play mode);
 *   tags: the tag row is shown at the end of the header (the Song view, not play mode; M203);
 *   notation: the Chord notation setting (As written when not given)
 */
export function stageSong(song, fontSize, { actions = '', header = CLOSED_HEADER, warning = false, tags = false, notation = DEFAULT_CHORD_NOTATION } = {}) {
  const report = warning ? unreadableReport(song) : null;
  const display = chordDisplay(song, notation);
  return html`
    <header class="song-header">
      <h1>${song.title}</h1>
      <div class="song-header__meta">
        <span class="song-header__artist" data-key-label="${song.key ? t('song.printedKey') : ''}">${artistName(song.artist)}</span>
        ${transposeChip(song, header.panel === 'transpose', display)}
        ${report ? unreadableChip(report, header.panel === 'unreadable') : ''}
        ${actions}
      </div>
      ${header.panel === 'transpose' ? transposePanel(song, header.failed, display) : ''}
      ${report && header.panel === 'unreadable' ? unreadablePanel(song, report, header.failed) : ''}
      ${songNote(song)}
      ${tags ? tagRow(song.tags) : ''}
    </header>
    ${songSheet(song, fontSize, display)}
    ${sourceLine(song.source)}
  `;
}

/**
 * The song header's panel: which one is open (the transpose panel, the unreadable
 * chords panel or none), and whether the last change in it failed to save.
 * @typedef {{ panel: 'transpose' | 'unreadable' | null, failed: boolean }} HeaderState
 */

/** @typedef {import('../../domain/chord-notation.js').ChordNotation} ChordNotation */

/**
 * The sheet for the song's format, with the chords as shown (moved by its
 * transposition, in the chosen notation) and the unreadable chords marked.
 * @param {import('../../domain/songs.js').Song} song
 * @param {number} fontSize
 * @param {import('../../domain/chord-notation.js').ChordDisplay} display
 */
function songSheet(song, fontSize, display) {
  const unreadable = unreadableTest(song);
  return song.format === 'chordpro'
    ? chordproSheet(song.text, fontSize, display.chord, unreadable)
    : plainSheet(song.text, fontSize, display.chord, unreadable);
}

/**
 * The quiet source line at the end ("Source: akordy.sk"): plain text, never a link;
 * nothing for a missing or empty source; spaces around it are ignored.
 * @param {string | undefined} source
 */
function sourceLine(source) {
  const text = source?.trim() ?? '';
  return text ? html`<p class="song-source">${t('song.source', { source: text })}</p>` : '';
}
