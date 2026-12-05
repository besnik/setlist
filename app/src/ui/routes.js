// The app's addresses (product specs songs.md, "Song view (M3)" and "Manage songs
// (M5)", and setlists.md, Navigation): the URL hash names the screen. `#/song/<id>`
// is the Song view of one song, `#/song/<id>/edit` its edit form, `#/new` the form of
// a new song, `#/setlists` the Setlists screen, `#/setlist/<id>` the screen of one
// setlist, `#/setlist/<id>/edit` its Edit setlist screen, `#/setlist/<id>/add` its
// song picker (Choose songs), `#/play/setlist/<id>/<song id>` play mode of a setlist at
// that song (product spec play-mode.md, The play queue), `#/export` the Export songs
// screen and `#/export-setlists` the Export setlists screen (product spec
// import-export.md, Export songs and Export setlists), `#/settings` the Settings
// screen (product spec settings.md); any other address is the
// Songs screen. Song and setlist ids are encoded in the address, so any id stays safe.
// Pure functions on strings, so views may build links; router.js follows the address.

/**
 * @typedef {{ screen: 'songs' } | { screen: 'song', id: string } | { screen: 'edit-song', id: string } | { screen: 'new-song' } | { screen: 'setlists' } | { screen: 'setlist', id: string } | { screen: 'edit-setlist', id: string } | { screen: 'choose-songs', id: string } | { screen: 'play-setlist', id: string, songId: string } | { screen: 'export-songs' } | { screen: 'export-setlists' } | { screen: 'settings' }} Route
 */

/** The address hash of the Songs screen, as a link names it (the start address '' shows it too). */
export const SONGS_HASH = '#/';

/** The address hash of the Setlists screen. */
export const SETLISTS_HASH = '#/setlists';

/** The address hash of the form of a new song. */
export const NEW_SONG_HASH = '#/new';

/** The address hash of the Export songs screen. */
export const EXPORT_SONGS_HASH = '#/export';

/** The address hash of the Export setlists screen. */
export const EXPORT_SETLISTS_HASH = '#/export-setlists';

/** The address hash of the Settings screen. */
export const SETTINGS_HASH = '#/settings';

const SONG_HASH = /^#\/song\/([^/]+)(\/edit)?$/;
const SETLIST_HASH = /^#\/setlist\/([^/]+)(\/edit|\/add)?$/;
const SETLIST_SCREENS = { '': 'setlist', '/edit': 'edit-setlist', '/add': 'choose-songs' };
const PLAY_SETLIST_HASH = /^#\/play\/setlist\/([^/]+)\/([^/]+)$/;

/**
 * The screen an address hash shows.
 * @param {string} hash `location.hash`, e.g. '#/song/sample-amazing-grace' or ''
 * @returns {Route}
 */
export function routeOf(hash) {
  if (hash === NEW_SONG_HASH) return { screen: 'new-song' };
  if (hash === SETLISTS_HASH) return { screen: 'setlists' };
  if (hash === EXPORT_SONGS_HASH) return { screen: 'export-songs' };
  if (hash === EXPORT_SETLISTS_HASH) return { screen: 'export-setlists' };
  if (hash === SETTINGS_HASH) return { screen: 'settings' };
  const play = PLAY_SETLIST_HASH.exec(hash);
  if (play !== null) return playSetlistRoute(play[1], play[2]);
  const setlist = SETLIST_HASH.exec(hash);
  if (setlist !== null) return withId(SETLIST_SCREENS[setlist[2] ?? ''], setlist[1]);
  const song = SONG_HASH.exec(hash);
  if (song === null) return { screen: 'songs' };
  return withId(song[2] ? 'edit-song' : 'song', song[1]);
}

// The route of a screen that names one item by its encoded id.
function withId(screen, encoded) {
  try {
    return { screen, id: decodeURIComponent(encoded) };
  } catch (error) {
    if (!(error instanceof URIError)) throw error;
    return { screen: 'songs' }; // a broken escape such as '%E0' names nothing
  }
}

// The route of play mode of a setlist, from the encoded setlist and song ids.
function playSetlistRoute(encodedId, encodedSongId) {
  const setlist = withId('play-setlist', encodedId);
  const song = withId('play-setlist', encodedSongId);
  if (!('id' in setlist) || !('id' in song)) return { screen: 'songs' };
  return { screen: 'play-setlist', id: setlist.id, songId: song.id };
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

/**
 * The address hash of a setlist's screen.
 * @param {string} id
 * @returns {string}
 */
export function setlistHash(id) {
  return `#/setlist/${encodeURIComponent(id)}`;
}

/**
 * The address hash of a setlist's Edit setlist screen.
 * @param {string} id
 * @returns {string}
 */
export function editSetlistHash(id) {
  return `${setlistHash(id)}/edit`;
}

/**
 * The address hash of a setlist's song picker (Choose songs).
 * @param {string} id
 * @returns {string}
 */
export function chooseSongsHash(id) {
  return `${setlistHash(id)}/add`;
}

/**
 * The address hash of play mode of a setlist at one of its songs.
 * @param {string} id the setlist's id
 * @param {string} songId
 * @returns {string}
 */
export function playSetlistHash(id, songId) {
  return `#/play/setlist/${encodeURIComponent(id)}/${encodeURIComponent(songId)}`;
}
