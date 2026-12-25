// Row buttons (design guidelines, "Row buttons"; product spec setlists.md, Edit
// setlist): Remove (×) at the start of an edit row, and the Move up (↑) and Move down (↓)
// buttons stacked at its end, so a tap meant for a move never hits Remove (CEO,
// 2026-12-01). Each button names its song with data-song, so the
// screen's delegated click knows which row it belongs to; their names are also the
// tooltips. A move that is not possible (the first song up, the last down) is disabled.
// Pure: the song and its place in, HTML out.

import { html } from '../html.js';
import { t } from '../texts.js';

// The icons: 20 px, 2 px stroke in the button's text color.
const UP_ICON = html`<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor"
  stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 16V4M5 9l5-5 5 5"/></svg>`;
const DOWN_ICON = html`<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor"
  stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 4v12M5 11l5 5 5-5"/></svg>`;
const REMOVE_ICON = html`<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor"
  stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15"/></svg>`;

/**
 * Remove (×), at the start of the row.
 * @param {{ songId: string }} row songId: the song of the row
 */
export function removeButton({ songId }) {
  return html`<button class="row-button row-button--remove" type="button" data-action="remove" data-song="${songId}" aria-label="${t('setlistEdit.remove')}" title="${t('setlistEdit.remove')}">${REMOVE_ICON}</button>`;
}

/**
 * Move up above Move down, at the end of the row.
 * @param {{ songId: string, first: boolean, last: boolean }} row
 *   songId: the song of the row; first, last: whether it is the first or last row
 *   (Move up or Move down is then disabled)
 */
export function moveButtons({ songId, first, last }) {
  return html`
    <div class="move-buttons">
      <button class="row-button" type="button" data-action="move-up" data-song="${songId}" aria-label="${t('setlistEdit.moveUp')}" title="${t('setlistEdit.moveUp')}" ${first && 'disabled'}>${UP_ICON}</button>
      <button class="row-button" type="button" data-action="move-down" data-song="${songId}" aria-label="${t('setlistEdit.moveDown')}" title="${t('setlistEdit.moveDown')}" ${last && 'disabled'}>${DOWN_ICON}</button>
    </div>
  `;
}
