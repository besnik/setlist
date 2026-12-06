// Key chip (design guidelines, "Song row"; songs.md, "Transpose panel (T-098)"): the
// song's key in a small tinted chip. The plain chip, with the key as written, is shared
// by the lists and stands in the song header of a song with the notation `unknown`;
// the stage screens show the button form, which opens the transpose panel
// (components/transpose-panel.js). A song without a key has no plain chip; its button
// form is a plain pill "Transpose" (or the shift, e.g. "+3").

import { html } from '../html.js';
import { canTranspose, newKey, songTransposition } from '../../domain/transpose.js';
import { TRANSPOSE_PANEL_ID, shiftText } from './transpose-panel.js';

/** @param {string} key the song's key, e.g. 'Am'; empty for none */
export function keyChip(key) {
  return key ? html`<span class="key-chip">${key}</span>` : '';
}

/**
 * The key chip of a stage screen: a button that opens and closes the transpose panel,
 * with ▾ (closed) or ▴ (open). Transposed, it reads "<original> → <new>" (or the key
 * as written and the shift, when the key cannot be read as a chord) with an outline.
 * A song with the notation `unknown` cannot be transposed: the plain chip.
 * @param {import('../../domain/songs.js').Song} song
 * @param {boolean} open the panel is open
 */
export function transposeChip(song, open) {
  if (!canTranspose(song)) return keyChip(song.key);
  const shift = song.transpose ?? 0;
  const arrow = html`<span class="key-chip__arrow" aria-hidden="true">${open ? '▴' : '▾'}</span>`;
  const expanded = String(open);
  if (!song.key) {
    return html`<button class="pill-button pill-button--plain transpose-pill" type="button" data-action="toggle-transpose"
      title="Transpose" aria-expanded="${expanded}" aria-controls="${TRANSPOSE_PANEL_ID}">${shift === 0 ? 'Transpose' : shiftText(shift)}${arrow}</button>`;
  }
  const transposition = songTransposition(song);
  const to = transposition && newKey(song.key, transposition);
  const label = !transposition
    ? song.key
    : to === null
      ? html`<span class="key-chip__from">${song.key}</span> ${shiftText(shift)}`
      : html`<span class="key-chip__from">${song.key}</span> → ${to}`;
  const transposed = transposition ? 'key-chip--transposed' : '';
  return html`<button class="key-chip key-chip--button ${transposed}" type="button" data-action="toggle-transpose"
    title="Transpose" aria-expanded="${expanded}" aria-controls="${TRANSPOSE_PANEL_ID}">${label}${arrow}</button>`;
}
