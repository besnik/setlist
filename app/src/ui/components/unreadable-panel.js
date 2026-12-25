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
import { t } from '../texts.js';

/** The id of the panel (the warning chip controls it). */
export const UNREADABLE_PANEL_ID = 'unreadable-panel';

const WARNING_ICON = html`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
  stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 2 20h20L12 3z"/><path d="M12 10v4M12 17h.01"/></svg>`;

const SWITCH_TO = {
  international: () => t('unreadable.switchToInternational'),
  german: () => t('unreadable.switchToGerman'),
};

const HINTS = {
  international: () => t('unreadable.hint.international'),
  german: () => t('unreadable.hint.german'),
};

/**
 * An unreadable chord in a sheet, as written, with its mark.
 * @param {string} chord
 */
export function unreadableChord(chord) {
  return html`<span class="unreadable-chord" title="${t('unreadable.chord')}">${chord}</span>`;
}

/**
 * The warning chip, or nothing when nothing is unreadable.
 * @param {import('../../domain/unreadable-chords.js').UnreadableReport} report
 * @param {boolean} open the panel is open
 */
export function unreadableChip({ count }, open) {
  if (count === 0) return '';
  return html`<button class="unreadable-chip ${open ? 'unreadable-chip--open' : ''}" type="button" data-action="toggle-unreadable"
    title="${t('unreadable.name')}" aria-label="${t('unreadable.nameWithCount', { count })}" aria-expanded="${String(open)}" aria-controls="${UNREADABLE_PANEL_ID}">${WARNING_ICON}<span>${count}</span></button>`;
}

/**
 * The panel, or nothing when nothing is unreadable.
 * @param {{ id: string, notation: string }} song
 * @param {import('../../domain/unreadable-chords.js').UnreadableReport} report
 * @param {boolean} failed the last switch could not be saved
 */
export function unreadablePanel({ id, notation }, { chords, key, count, ambiguous, fix }, failed) {
  if (count === 0) return '';
  const items = [...chords, ...(key === null ? [] : [t('unreadable.key', { key })])];
  const reason = ambiguous ? HINTS[/** @type {'international' | 'german'} */ (notation)]() : t('unreadable.hint.unknown', { count });
  const hint = fix ? reason : `${reason} ${t('unreadable.fixInEdit', { count })}`;
  return html`
    <div class="unreadable-panel" id="${UNREADABLE_PANEL_ID}" role="group" aria-label="${t('unreadable.name')}">
      ${failed ? failureMessage(SAVE_FAILURE, 'unreadable-panel__failure') : ''}
      <h2 class="unreadable-panel__heading">${t('unreadable.heading', { count })}</h2>
      <ul class="unreadable-panel__list">${items.map((item) => html`<li class="unreadable-panel__item">${item}</li>`)}</ul>
      <p class="unreadable-panel__hint">${hint}</p>
      <div class="unreadable-panel__actions">
        ${fix ? html`<button class="pill-button pill-button--accent unreadable-panel__switch" type="button" data-action="switch-notation"
          data-notation="${fix}">${SWITCH_TO[fix]()}</button>` : ''}
        <a class="pill-button pill-button--plain unreadable-panel__edit" href="${editSongHash(id)}">${t('common.editSong')}</a>
      </div>
    </div>
  `;
}
