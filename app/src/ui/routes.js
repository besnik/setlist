// The app's addresses (product spec songs.md, "Song view (M3)" and "Manage songs
// (M5)"): the URL hash names the screen. `#/song/<id>` is the Song view of one song,
// `#/song/<id>/edit` its edit form, `#/new` the form of a new song; any other address
// is the Songs screen. Song ids are encoded in the address, so any id stays safe.
// Pure functions on strings, so views may build links; router.js follows the address.

/**
 * @typedef {{ screen: 'songs' } | { screen: 'song', id: string } | { screen: 'edit-song', id: string } | { screen: 'new-song' }} Route
 */

/** The address hash of the form of a new song. */
export const NEW_SONG_HASH = '#/new';

const SONG_HASH = /^#\/song\/([^/]+)(\/edit)?$/;

/**
 * The screen an address hash shows.
 * @param {string} hash `location.hash`, e.g. '#/song/sample-amazing-grace' or ''
 * @returns {Route}
 */
export function routeOf(hash) {
  if (hash === NEW_SONG_HASH) return { screen: 'new-song' };
  const match = SONG_HASH.exec(hash);
  if (match === null) return { screen: 'songs' };
  const [, encoded, edit] = match;
  try {
    return { screen: edit ? 'edit-song' : 'song', id: decodeURIComponent(encoded) };
  } catch (error) {
    if (!(error instanceof URIError)) throw error;
    return { screen: 'songs' }; // a broken escape such as '%E0' names no song
  }
}

/**
 * The address hash of a song's Song view.
 * @param {string} id
 * @returns {string}
 */
export function songHash(id) {
  return `#/song/${encodeURIComponent(id)}`;
}

/**
 * The address hash of a song's edit form.
 * @param {string} id
 * @returns {string}
 */
export function editSongHash(id) {
  return `${songHash(id)}/edit`;
}
