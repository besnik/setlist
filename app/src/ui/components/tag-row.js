// The tag row of the Song view (product spec songs.md, "Song tags", M203 — Tags in the
// Song view; look in the stage UX): a quiet row of small pills below the song header's
// artist row, at most 3, the rest behind a "+N" pill whose tap shows all of them
// (ui/tag-chips.js, showAllTags; the CSS hides `data-extra="true"`). Each
// tag is a button (`filter-by-tag`, the tag's key in data-item): a tap opens the Songs
// screen filtered by it (ui/screens/song-screen.js). A song without tags has no row.
// Shown by the Song view only: play mode and print do not show tags.

import { html } from '../html.js';
import { tagKey } from '../../domain/song-tags.js';
import { t } from '../texts.js';

/** How many tags show before "+N". */
export const VISIBLE_TAGS = 3;

/**
 * @param {readonly string[] | undefined} tags the song's tags (sorted, as stored)
 */
export function tagRow(tags) {
  if (!tags || tags.length === 0) return '';
  const more = tags.length - VISIBLE_TAGS;
  return html`<div class="song-tags" role="group" aria-label="${t('common.tags')}">
    ${tags.map((tag, index) => html`<button class="tag-pill tag-pill--small tag-pill--muted song-tags__tag" type="button" data-action="filter-by-tag"
      data-item="${tagKey(tag)}" data-extra="${String(index >= VISIBLE_TAGS)}">${tag}</button>`)}
    ${more > 0 ? html`<button class="tag-pill tag-pill--small song-tags__more" type="button" data-action="show-all-tags"
      aria-label="${t('song.moreTags', { count: more })}">+${more}</button>` : ''}
  </div>`;
}
