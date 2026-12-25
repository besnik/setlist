// Search field (product spec songs.md, "Search"; design guidelines, "Search field"):
// the native search input above a song list, with a magnifier in front of the text
// (T-150); the placeholder names the tags the search also looks in (M203). Shared by
// the Songs screen, the song picker and Export songs; the screen
// filters its list on the field's `search` action as the user types. The clear button
// is the browser's own, where it has one.

import { html } from '../html.js';
import { t } from '../texts.js';

// The magnifier: 20 px, 2 px stroke in the muted color (CSS); decoration only.
const MAGNIFIER = html`<svg class="search-box__icon" width="20" height="20" viewBox="0 0 24 24" fill="none"
  stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/></svg>`;

/** @param {string} text the search text to show, e.g. the screen's kept query text */
export function searchField(text) {
  return html`<div class="search-box">${MAGNIFIER}<input class="search-field" type="search" placeholder="${t('search.placeholder')}"
    aria-label="${t('search.label')}" autocomplete="off" value="${text}" data-action="search"></div>`;
}
