// Link row (design guidelines, "Link row", M101): a link to a web page that fills a
// whole row of a card, at least 44 px high: the label, an optional text below it and an
// "opens outside" icon at the end; the page opens in a new tab. Rows in one list are
// divided by a line. Pure: the rows in, HTML out.

import { html } from '../html.js';

const EXTERNAL_ICON = html`<svg class="link-row__icon" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor"
  stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 4h5v5M16 4l-7 7M14 12v4H4V6h4"/></svg>`;

/**
 * @typedef {{ label: string, text?: string, href: string, sameWindow?: boolean }} LinkRow
 *   href: a web page (http or https), or with sameWindow a page of the app itself, which
 *   opens in this window (a new tab of the iPhone home screen app opens Safari, which has
 *   no offline copy) and has no "opens outside" icon
 */

/**
 * A list of link rows.
 * @param {readonly LinkRow[]} rows
 */
export function linkRows(rows) {
  return html`<ul class="link-rows">${rows.map((row) => html`<li>${linkRow(row)}</li>`)}</ul>`;
}

/** @param {LinkRow} row */
function linkRow({ label, text, href, sameWindow }) {
  const body = html`<span class="link-row__text"><span class="link-row__label">${label}</span>${text ? html`<span class="link-row__note">${text}</span>` : ''}</span>`;
  if (sameWindow) return html`<a class="link-row" href="${href}">${body}<span class="link-row__go" aria-hidden="true">›</span></a>`;
  return html`<a class="link-row" href="${href}" target="_blank" rel="noopener noreferrer">${body}${EXTERNAL_ICON}</a>`;
}
