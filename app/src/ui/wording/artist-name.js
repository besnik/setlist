// Artist name (product spec songs.md, "Song list" and "Song view"): the text shown for a
// song's artist, "Unknown artist" when it is empty. Shared by every row and header that
// shows an artist, so the fallback lives in one place. Plain text in the language shown;
// the caller puts it in its own element, and `html` escapes it there.

import { t } from '../texts.js';

/** @param {string} artist the song's artist; empty when unknown */
export function artistName(artist) {
  return artist || t('common.unknownArtist');
}
