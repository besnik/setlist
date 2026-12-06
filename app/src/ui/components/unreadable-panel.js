// Chords the app cannot read (product spec songs.md, "Chords the app cannot read" and
// "Unreadable chords (T-101)"): the mark of an unreadable chord in the sheets, and in
// the Song view the warning chip "⚠ N" after the key chip with the panel it opens —
// the list, a hint, Switch to German / International (only when that fixes everything)
// and Edit song (a link to the song form, as Edit of the stage top bar). The failure
// message of Save fails at the panel's top after a failed switch. ui/unreadable.js does
// what the chip and the switch do. Pure: state in, HTML out.

import { html } from '../html.js';
import { editSongHash } from '../routes.js';
import { SAVE_FAILURE, failureMessage } from './failure-message.js';

/** The id of the panel (the warning chip controls it). */
export const UNREADABLE_PANEL_ID = 'unreadable-panel';

const CHIP_NAME = "Chords that can't be transposed";

const WARNING_ICON = html`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
  stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 2 20h20L12 3z"/><path d="M12 10v4M12 17h.01"/></svg>`;

const NOTATION_NAMES = { international: 'International', german: 'German' };

const HINTS = {
  international: 'In International notation H is not a note name.',
  german: 'In German notation B already means B flat.',
};

/**
 * An unreadable chord in a sheet, as written, with its mark.
 * @param {string} chord
 */
export function unreadableChord(chord) {
  return html`<span class="unreadable-chord" title="Can't be transposed">${chord}</span>`;
}

/**
 * The warning chip, or nothing when nothing is unreadable.
 * @param {import('../../domain/unreadable-chords.js').UnreadableReport} report
 * @param {boolean} open the panel is open
 */
export function unreadableChip({ count }, open) {
  if (count === 0) return '';
  return html`<button class="unreadable-chip ${open ? 'unreadable-chip--open' : ''}" type="button" data-action="toggle-unreadable"
    title="${CHIP_NAME}" aria-label="${CHIP_NAME}: ${count}" aria-expanded="${String(open)}" aria-controls="${UNREADABLE_PANEL_ID}">${WARNING_ICON}<span>${count}</span></button>`;
}

/**
 * The panel, or nothing when nothing is unreadable.
 * @param {{ id: string, notation: string }} song
 * @param {import('../../domain/unreadable-chords.js').UnreadableReport} report
 * @param {boolean} failed the last switch could not be saved
 */
export function unreadablePanel({ id, notation }, { chords, key, count, ambiguous, fix }, failed) {
  if (count === 0) return '';
  const items = [...chords, ...(key === null ? [] : [`Key ${key}`])];
  const reason = ambiguous ? HINTS[/** @type {'international' | 'german'} */ (notation)] : "The app doesn't know these chords.";
  const hint = fix ? reason : `${reason} Fix them in Edit.`;
  return html`
    <div class="unreadable-panel" id="${UNREADABLE_PANEL_ID}" role="group" aria-label="${CHIP_NAME}">
      ${failed ? failureMessage(SAVE_FAILURE, 'unreadable-panel__failure') : ''}
      <h2 class="unreadable-panel__heading">${count} ${count === 1 ? 'chord' : 'chords'} can't be transposed</h2>
      <ul class="unreadable-panel__list">${items.map((item) => html`<li class="unreadable-panel__item">${item}</li>`)}</ul>
      <p class="unreadable-panel__hint">${hint}</p>
      <div class="unreadable-panel__actions">
        ${fix ? html`<button class="pill-button pill-button--accent unreadable-panel__switch" type="button" data-action="switch-notation"
          data-notation="${fix}">Switch to ${NOTATION_NAMES[fix]}</button>` : ''}
        <a class="pill-button pill-button--plain unreadable-panel__edit" href="${editSongHash(id)}">Edit song</a>
      </div>
    </div>
  `;
}
