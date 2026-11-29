// Search field (product spec songs.md, "Search"; design guidelines, "Search field"):
// the native search input above a song list. Shared by the Songs screen and the song
// picker; the screen filters its list on the field's `search` action as the user types.

import { html } from '../html.js';

/** @param {string} text the search text to show, e.g. the screen's kept query text */
export function searchField(text) {
  return html`<input class="search-field" type="search" placeholder="Search title, artist, key"
    aria-label="Search songs" autocomplete="off" value="${text}" data-action="search">`;
}
