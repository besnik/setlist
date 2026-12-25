// Transpose panel (product spec songs.md, Transpose and "Transpose panel (T-098)"):
// opened from the key chip of a stage screen, inline in the song header (it covers
// nothing). −1 and +1 with the result between them, Reset and Done below; the failure
// message of Save fails at its top after a failed save. Shared by the Song view and
// play mode through components/stage-song.js; ui/transpose.js does what the buttons
// do. The keys are shown in the chosen chord notation (songs.md, Chord notation, M10),
// as domain/chord-notation.js (chordDisplay) gives them. Pure: state in, HTML out.

import { html } from '../html.js';
import { canTranspose, isReadableKey } from '../../domain/transpose.js';
import { SAVE_FAILURE, failureMessage } from './failure-message.js';
import { t } from '../texts.js';

/** The id of the panel (the key chip controls it). */
export const TRANSPOSE_PANEL_ID = 'transpose-panel';

/**
 * A shift with its sign, '+3' or '−2' (a real minus sign).
 * @param {number} shift
 */
export function shiftText(shift) {
  return shift > 0 ? `+${shift}` : `−${-shift}`;
}

/**
 * The line under the keys: 'original key', '+1 semitone', '−2 semitones'.
 * @param {number} shift
 */
export function semitonesText(shift) {
  if (shift === 0) return t('transpose.originalKey');
  return t('transpose.semitones', { count: Math.abs(shift), shift: shiftText(shift) });
}

/**
 * The panel of the song, or nothing when the song cannot be transposed (notation
 * `unknown`).
 * @param {import('../../domain/songs.js').Song} song
 * @param {boolean} failed the last tap could not be saved
 * @param {import('../../domain/chord-notation.js').ChordDisplay} display the key and the new key as shown in the chosen chord notation
 */
export function transposePanel(song, failed, display) {
  if (!canTranspose(song)) return '';
  const shift = song.transpose ?? 0;
  const readable = isReadableKey(song.key, song.notation);
  const { key, newKey } = display;
  const keys = !readable
    ? ''
    : newKey
      ? html`<div class="transpose-panel__keys"><span class="transpose-panel__from">${key}</span> → <span class="transpose-panel__to">${newKey}</span></div>`
      : html`<div class="transpose-panel__keys"><span class="transpose-panel__to">${key}</span></div>`;
  return html`
    <div class="transpose-panel" id="${TRANSPOSE_PANEL_ID}" role="group" aria-label="${t('transpose.title')}">
      ${failed ? failureMessage(SAVE_FAILURE, 'transpose-panel__failure') : ''}
      <div class="transpose-panel__row">
        <button class="transpose-panel__step" type="button" data-action="transpose-down" title="${t('transpose.down')}" aria-label="${t('transpose.down')}">−1</button>
        <div class="transpose-panel__result" aria-live="polite">
          ${keys}
          <div class="transpose-panel__shift">${semitonesText(shift)}</div>
        </div>
        <button class="transpose-panel__step" type="button" data-action="transpose-up" title="${t('transpose.up')}" aria-label="${t('transpose.up')}">+1</button>
      </div>
      <div class="transpose-panel__actions">
        <button class="pill-button pill-button--plain transpose-panel__reset" type="button" data-action="transpose-reset"
          ${shift === 0 ? 'disabled' : ''}>${readable ? t('transpose.resetTo', { key }) : t('transpose.reset')}</button>
        <button class="pill-button pill-button--accent transpose-panel__done" type="button" data-action="transpose-done">${t('common.done')}</button>
      </div>
    </div>
  `;
}
