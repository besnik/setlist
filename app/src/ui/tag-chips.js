// The tag rows at work on the page (product spec songs.md, "Song tags", M203): the parts
// that change a drawn row in place, so the components stay pure (ARCHITECTURE.md,
// "Screens and routing").
//
// - The tag filter (components/tag-filter.js) of the Songs screen and the song picker:
//   the chip of the tag that is on is marked pressed without drawing the row again, so
//   it keeps its sideways scroll position and the focus.
// - The tag row of the Song view (components/tag-row.js): "+N" shows the tags behind it.

/**
 * Marks the chip of the tag that is on as pressed and the others as not.
 * @param {Element} root the screen
 * @param {string} on the key of the tag that is on; '' for none
 */
export function markTagOn(root, on) {
  for (const chip of root.querySelectorAll('.tag-filter__chip')) {
    chip.setAttribute('aria-pressed', String(/** @type {HTMLElement} */ (chip).dataset.item === on));
  }
}

/**
 * Shows the tags behind "+N" (the CSS hides `data-extra="true"`) and takes the pill
 * away; the focus moves to the first tag that was hidden.
 * @param {Element} root the screen
 */
export function showAllTags(root) {
  const extra = /** @type {HTMLElement[]} */ ([...root.querySelectorAll('.song-tags [data-extra="true"]')]);
  for (const tag of extra) tag.dataset.extra = 'false';
  root.querySelector('.song-tags__more')?.remove();
  extra[0]?.focus();
}
