// Tag filter (product spec songs.md, "Song tags" — Filter by a tag; setlists.md, Choose
// songs; look chosen in T-177: one row of chips that scrolls sideways): every tag of the
// songbook once, in its most used spelling and sorted (domain/song-tags.js,
// libraryTags), each a toggle button below the search field. One component for the
// Songs screen and the song picker; the screen keeps the tag that is on in its query
// (domain/song-search.js, toggleTag) and turns it on or off on the `tag-filter` action,
// whose element carries the tag's key in data-item; ui/tag-chips.js marks the chip on
// without drawing the row again. A songbook without tags has no row.

import { html } from '../html.js';
import { t } from '../texts.js';

/**
 * The row of tag chips, or nothing when the songbook has no tags.
 * @param {readonly import('../../domain/song-tags.js').LibraryTag[]} tags the songbook's tags (libraryTags)
 * @param {string} on the key of the tag that is on; '' for none
 */
export function tagFilter(tags, on) {
  if (tags.length === 0) return html``;
  return html`<div class="tag-filter" role="group" aria-label="${t('tagFilter.label')}">${tags.map(({ tag, key }) => html`<button
    class="tag-pill tag-filter__chip" type="button" data-action="tag-filter" data-item="${key}" aria-pressed="${String(key === on)}">${tag}</button>`)}</div>`;
}
