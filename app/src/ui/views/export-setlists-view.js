// Export setlists (product spec import-export.md, "Export setlists" and "Export
// setlists screen"): the failure message after an Export that could not read the
// data, the heading "Export setlists", the number of checked setlists below it, then
// every setlist as a checkbox row in the card list (T-169) — its name and the number
// of its songs that exist, none checked when it opens — or the empty state, and the bottom action bar with
// Cancel and Export (disabled while no setlist is checked). No search, no tab bar, no
// back button. The count and the message sit in their own elements, so the screen
// renders only them again.
// It looks like Export songs but shares no code with it: the two screens may change
// apart. A pure view: state in, HTML out.

import { html } from '../html.js';
import { actionBar } from '../components/action-bar.js';
import { checkboxRow } from '../components/checkbox-row.js';
import { failureMessage } from '../components/failure-message.js';
import { t } from '../texts.js';

/**
 * One row: the setlist and the number of its songs that exist.
 * @typedef {{ setlist: import('../../domain/setlists.js').Setlist, songCount: number }} ExportSetlistRow
 */

/**
 * The whole screen.
 * @param {{ rows: ExportSetlistRow[], checked: Set<string> }} state
 *   rows: in the order of the Setlists screen; checked: the ids of the checked setlists
 */
export function exportSetlistsView({ rows, checked }) {
  return html`
    <div id="export-setlists-failure"></div>
    <header class="export-setlists-header">
      <h1>${t('menu.exportSetlists')}</h1>
      <p class="export-setlists-header__count" id="export-setlists-count">${exportSetlistsCount(checked.size)}</p>
    </header>
    ${exportSetlistList(rows, checked)}
    ${actionBar([
      { label: t('common.cancel'), action: 'cancel', variant: 'plain' },
      { label: t('export.export'), action: 'export', variant: 'accent', disabled: checked.size === 0 },
    ])}
  `;
}

/**
 * The line below the heading: the number of checked setlists, e.g. "2 selected".
 * @param {number} count
 */
export function exportSetlistsCount(count) {
  return t('common.selected', { count });
}

/**
 * The checkbox rows, or "No setlists yet." when there are none.
 * @param {ExportSetlistRow[]} rows
 * @param {Set<string>} checked
 */
function exportSetlistList(rows, checked) {
  if (rows.length === 0) return html`<p class="empty-state">${t('export.noSetlists')}</p>`;
  return html`<ul class="export-setlist-list card-list">${rows.map(({ setlist, songCount }) => checkboxRow({
    action: 'toggle',
    item: setlist.id,
    checked: checked.has(setlist.id),
    content: html`
      <div class="checkbox-row__text">
        <div class="checkbox-row__name">${setlist.name}</div>
        <div class="checkbox-row__count">${t('common.songs', { count: songCount })}</div>
      </div>
    `,
  }))}</ul>`;
}

/**
 * The message at the top after an Export that wrote nothing (the data could not be
 * read); nothing when `message` is null.
 * @param {string | null} message
 */
export function exportSetlistsFailure(message) {
  return message ? failureMessage(message, 'export-setlists-failure') : html``;
}
