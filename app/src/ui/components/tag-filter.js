// Tag filter (product spec songs.md, "Song tags" — Filter by a tag; setlists.md, Choose
// songs; look chosen in T-177: one row of chips that scrolls sideways): every tag of the
// songbook once, in its most used spelling and sorted (domain/song-tags.js,
// libraryTags), each a toggle button below the search field. One component for the
// Songs screen and the song picker; the screen keeps the tag that is on in its query
// (domain/song-search.js) and turns it on or off on the `tag-filter` action, whose
// element carries the tag's key in data-item. A songbook without tags has no row.

import { html } from '../html.js';

/**
 * The row of tag chips, or nothing when the songbook has no tags.
 * @param {readonly import('../../domain/song-tags.js').LibraryTag[]} tags the songbook's tags (libraryTags)
 * @param {string} on the key of the tag that is on; '' for none
 */
export function tagFilter(tags, on) {
  if (tags.length === 0) return html``;
  return html`<div class="tag-filter" role="group" aria-label="Filter by tag">${tags.map(({ tag, key }) => html`<button
    class="tag-filter__chip" type="button" data-action="tag-filter" data-item="${key}" aria-pressed="${String(key === on)}">${tag}</button>`)}</div>`;
}

/**
 * Marks the chip of the tag that is on as pressed and the others as not, without
 * rendering the row again, so it keeps its sideways scroll position and the focus.
 * @param {Element} root the screen
 * @param {string} on the key of the tag that is on; '' for none
 */
export function markTagOn(root, on) {
  for (const chip of root.querySelectorAll('.tag-filter__chip')) {
    chip.setAttribute('aria-pressed', String(/** @type {HTMLElement} */ (chip).dataset.item === on));
  }
}

/**
 * The query after a tap on a tag's chip: the tag that was off is on (in place of any
 * other), the tag that was on is off.
 * @param {import('../../domain/song-search.js').SongQuery} query
 * @param {string} key the key of the tapped tag
 * @returns {import('../../domain/song-search.js').SongQuery}
 */
export function toggleTag(query, key) {
  return { ...query, tag: query.tag === key ? '' : key };
}
