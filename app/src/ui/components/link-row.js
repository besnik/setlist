// Link row (design guidelines, "Link row", M101): a link that fills a whole row of a
// card, at least 44 px high: the label, an optional text below it and an icon at the
// end — a mail icon for an e-mail, an "opens outside" icon for a page that opens in a
// new tab. Rows in one list are divided by a line. Pure: the row in, HTML out.

import { html } from '../html.js';

const ICONS = {
  mail: html`<svg class="link-row__icon" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor"
  stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="14" height="10" rx="2"/><path d="M3.5 6l6.5 5 6.5-5"/></svg>`,
  external: html`<svg class="link-row__icon" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor"
  stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 4h5v5M16 4l-7 7M14 12v4H4V6h4"/></svg>`,
};

/**
 * @typedef {{ label: string, text?: string, href: string, icon: 'mail' | 'external' }} LinkRow
 *   href: a mailto address (icon mail) or a web page (icon external: opens in a new tab)
 */

/**
 * A list of link rows.
 * @param {readonly LinkRow[]} rows
 */
export function linkRows(rows) {
  return html`<ul class="link-rows">${rows.map((row) => html`<li>${linkRow(row)}</li>`)}</ul>`;
}

/** @param {LinkRow} row */
function linkRow({ label, text, href, icon }) {
  const content = html`<span class="link-row__text"><span class="link-row__label">${label}</span>${text ? html`<span class="link-row__note">${text}</span>` : ''}</span>${ICONS[icon]}`;
  if (icon === 'external') return html`<a class="link-row" href="${href}" target="_blank" rel="noopener noreferrer">${content}</a>`;
  return html`<a class="link-row" href="${href}">${content}</a>`;
}
