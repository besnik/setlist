// Key chip (design guidelines, "Song row"; songs.md, "Transpose panel (T-098)"): the
// song's key in a small tinted chip. The plain chip, with the key as written, is shared
// by the lists and stands in the song header of a song with the notation `unknown`;
// the stage screens show the button form, which opens the transpose panel
// (components/transpose-panel.js). A song without a key has no plain chip; its button
// form is a plain pill "Transpose" (or the shift, e.g. "+3").
// Keys are shown in the chosen chord notation (songs.md, Chord notation, M10): the
// caller passes the key as shown (domain/chord-notation.js, shownKey and chordDisplay).

import { html } from '../html.js';
import { canTranspose } from '../../domain/transpose.js';
import { TRANSPOSE_PANEL_ID, shiftText } from './transpose-panel.js';
import { t } from '../texts.js';

// The arrow: a 14 px chevron drawn with a 2 px line in the chip's text color; CSS turns
// it up while the panel is open (aria-expanded).
const CHEVRON = html`<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
  stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>`;

/** @param {string} key the song's key as shown, e.g. 'Am'; empty for none */
export function keyChip(key) {
  return key ? html`<span class="key-chip">${key}</span>` : '';
}

/**
 * The key chip of a stage screen: a button that opens and closes the transpose panel,
 * with a small down arrow that turns up while the panel is open (T-151). Transposed, it reads "<original> → <new>" (or the key
 * as written and the shift, when the key cannot be read as a chord) with an outline.
 * A song with the notation `unknown` cannot be transposed: the plain chip.
 * @param {import('../../domain/songs.js').Song} song
 * @param {boolean} open the panel is open
 * @param {import('../../domain/chord-notation.js').ChordDisplay} display the key and the new key as shown in the chosen chord notation
 */
export function transposeChip(song, open, display) {
  if (!canTranspose(song)) return keyChip(display.key);
  const shift = song.transpose ?? 0;
  const arrow = html`<span class="key-chip__arrow" aria-hidden="true">${CHEVRON}</span>`;
  const expanded = String(open);
  if (!song.key) {
    return html`<button class="pill-button pill-button--plain transpose-pill" type="button" data-action="toggle-transpose"
      title="${t('transpose.title')}" aria-expanded="${expanded}" aria-controls="${TRANSPOSE_PANEL_ID}">${shift === 0 ? t('transpose.title') : shiftText(shift)}${arrow}</button>`;
  }
  const { key, newKey } = display;
  const label = !display.transposed
    ? key
    : newKey === null
      ? html`<span class="key-chip__from">${key}</span> ${shiftText(shift)}`
      : html`<span class="key-chip__from">${key}</span> → ${newKey}`;
  const transposed = display.transposed ? 'key-chip--transposed' : '';
  return html`<button class="key-chip key-chip--button ${transposed}" type="button" data-action="toggle-transpose"
    title="${t('transpose.title')}" aria-expanded="${expanded}" aria-controls="${TRANSPOSE_PANEL_ID}">${label}${arrow}</button>`;
}
