// Artist name (product spec songs.md, "Song list" and "Song view"): the text shown for a
// song's artist, "Unknown artist" when it is empty. Shared by the song list and the
// Song view (later by setlist rows and the play-mode header), so the fallback lives in
// one place. Returns plain text; the caller puts it in its own element, and `html`
// escapes it there.

import { t } from '../texts.js';

/** @param {string} artist the song's artist; empty when unknown */
export function artistName(artist) {
  return artist || t('common.unknownArtist');
}
