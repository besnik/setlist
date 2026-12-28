// The app's addresses (product specs songs.md, "Song view (M3)" and "Manage songs
// (M5)", and setlists.md, Navigation): the URL hash names the screen. `#/song/<id>`
// is the Song view of one song, `#/song/<id>/edit` its edit form, `#/new` the form of
// a new song, `#/setlists` the Setlists screen, `#/band` the Band screen (live-room.md), `#/setlist/<id>` the screen of one
// setlist, `#/setlist/<id>/edit` its Edit setlist screen, `#/setlist/<id>/add` its
// song picker (Choose songs), `#/play/setlist/<id>/<song id>` play mode of a setlist at
// that song (product spec play-mode.md, The play queue), `#/play/guest/<song id>` play mode
// of the guest setlist (live-room.md), `#/play/room/<PIN>/<song id>` play mode of a room this
// device leads, `#/start-room` and `#/start-room/<setlist id>` the
// Start a room screen, `#/room/<PIN>` the screen of a room this device leads, `#/join` the Join a room screen and
// `#/join/<PIN>` the same with the PIN filled in (the link to join), `#/export` the Export songs
// screen and `#/export-setlists` the Export setlists screen (product spec
// import-export.md, Export songs and Export setlists), `#/settings` the Settings
// screen and `#/about` the About screen (product spec settings.md); any other address is the
// Songs screen. Song and setlist ids are encoded in the address, so any id of a checked record
// (isRecordId in domain/song-fields.js) stays safe.
// Pure functions on strings, so views may build links; router.js follows the address.
//
// Where a screen closes to (closeTo, goneTo) and which screen an address of a missing
// record shows (missingTo) are decided here, in one place, for every screen; the
// router follows them (navigation.close, navigation.closeGone and a load that finds
// nothing). Opened from a screen of the app, closing goes back in the history, so the
// history does not grow; opened by its address (or from another screen), there may
// be another website before it, so a fixed screen takes its place and the app never
// leaves to the previous website.

/**
 * @typedef {{ screen: 'songs' } | { screen: 'song', id: string } | { screen: 'edit-song', id: string } | { screen: 'new-song' } | { screen: 'setlists' } | { screen: 'band' } | { screen: 'start-room', id?: string } | { screen: 'room', pin: string } | { screen: 'join', pin?: string } | { screen: 'setlist', id: string } | { screen: 'edit-setlist', id: string } | { screen: 'choose-songs', id: string } | { screen: 'play-setlist', id: string, songId: string } | { screen: 'play-guest', songId: string } | { screen: 'play-room', pin: string, songId: string } | { screen: 'export-songs' } | { screen: 'export-setlists' } | { screen: 'settings' } | { screen: 'about' }} Route
 */

/** The address hash of the Songs screen, as a link names it (the start address '' shows it too). */
export const SONGS_HASH = '#/';

/** The address hash of the Setlists screen. */
export const SETLISTS_HASH = '#/setlists';

/** The address hash of the Band screen. */
export const BAND_HASH = '#/band';

/** The address hash of the Join a room screen. */
export const JOIN_HASH = '#/join';

/** The address hash of the form of a new song. */
export const NEW_SONG_HASH = '#/new';

/** The address hash of the Export songs screen. */
export const EXPORT_SONGS_HASH = '#/export';

/** The address hash of the Export setlists screen. */
export const EXPORT_SETLISTS_HASH = '#/export-setlists';

/** The address hash of the Settings screen. */
export const SETTINGS_HASH = '#/settings';

/** The address hash of the About screen. */
export const ABOUT_HASH = '#/about';

const SONG_HASH = /^#\/song\/([^/]+)(\/edit)?$/;
const SETLIST_HASH = /^#\/setlist\/([^/]+)(\/edit|\/add)?$/;
const SETLIST_SCREENS = { '': 'setlist', '/edit': 'edit-setlist', '/add': 'choose-songs' };
const PLAY_SETLIST_HASH = /^#\/play\/setlist\/([^/]+)\/([^/]+)$/;
const START_ROOM_HASH = /^#\/start-room(?:\/([^/]+))?$/;
const JOIN_LINK_HASH = /^#\/join\/(?:(\d{4})$)?/;
const ROOM_HASH = /^#\/room\/(\d{4})$/;
const PLAY_GUEST_HASH = /^#\/play\/guest\/([^/]+)$/;
const PLAY_ROOM_HASH = /^#\/play\/room\/(\d{4})\/([^/]+)$/;

/**
 * The screen an address hash shows.
 * @param {string} hash `location.hash`, e.g. '#/song/sample-amazing-grace' or ''
 * @returns {Route}
 */
export function routeOf(hash) {
  if (hash === NEW_SONG_HASH) return { screen: 'new-song' };
  if (hash === SETLISTS_HASH) return { screen: 'setlists' };
  if (hash === BAND_HASH) return { screen: 'band' };
  if (hash === JOIN_HASH) return { screen: 'join' };
  if (hash === EXPORT_SONGS_HASH) return { screen: 'export-songs' };
  if (hash === EXPORT_SETLISTS_HASH) return { screen: 'export-setlists' };
  if (hash === SETTINGS_HASH) return { screen: 'settings' };
  if (hash === ABOUT_HASH) return { screen: 'about' };
  const play = PLAY_SETLIST_HASH.exec(hash);
  if (play !== null) return playSetlistRoute(play[1], play[2]);
  const guest = PLAY_GUEST_HASH.exec(hash);
  if (guest !== null) return playGuestRoute(guest[1]);
  const led = PLAY_ROOM_HASH.exec(hash);
  if (led !== null) return playRoomRoute(led[1], led[2]);
  const start = START_ROOM_HASH.exec(hash);
  if (start !== null) return start[1] === undefined ? { screen: 'start-room' } : withId('start-room', start[1]);
  const join = JOIN_LINK_HASH.exec(hash);
  if (join !== null) return join[1] === undefined ? { screen: 'join' } : { screen: 'join', pin: join[1] }; // no PIN in the link: an empty form
  const room = ROOM_HASH.exec(hash);
  if (room !== null) return { screen: 'room', pin: room[1] };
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

// The route of play mode of the guest setlist, from the encoded song id.
function playGuestRoute(encodedSongId) {
  const song = withId('play-guest', encodedSongId);
  return 'id' in song ? { screen: 'play-guest', songId: song.id } : song;
}

// The route of play mode of a room this device leads, from its PIN and the encoded song id.
function playRoomRoute(pin, encodedSongId) {
  const song = withId('play-room', encodedSongId);
  return 'id' in song ? { screen: 'play-room', pin, songId: song.id } : song;
}

/**
 * Where a screen goes: back in the history, or this address hash in place of the
 * screen's own ('' is the start address, which shows the Songs screen).
 * @typedef {{ back: true } | { hash: string }} Target
 */

/** @type {Target} */
const BACK = Object.freeze({ back: true });

/**
 * How a screen closes: the screens before it from which closing goes back (`any`:
 * every screen of the app), and the address it shows in place otherwise.
 * @typedef {{ backFrom: 'any' | readonly Route['screen'][], to: (route: Route) => string }} Closing
 */

/** @type {Partial<Record<Route['screen'], Closing>>} */
const CLOSE = {
  song: { backFrom: 'any', to: () => '' },
  'edit-song': { backFrom: 'any', to: (route) => songHash(idOf(route)) },
  'new-song': { backFrom: 'any', to: () => '' },
  setlist: { backFrom: ['setlists'], to: () => SETLISTS_HASH },
  'edit-setlist': { backFrom: ['setlist'], to: (route) => setlistHash(idOf(route)) },
  'choose-songs': { backFrom: ['setlist'], to: (route) => setlistHash(idOf(route)) },
  'play-setlist': { backFrom: ['setlist'], to: (route) => setlistHash(idOf(route)) },
  'play-guest': { backFrom: ['band'], to: () => BAND_HASH },
  'play-room': { backFrom: ['band', 'room'], to: () => BAND_HASH },
  'start-room': { backFrom: ['band', 'setlist'], to: () => BAND_HASH },
  room: { backFrom: ['band'], to: () => BAND_HASH },
  join: { backFrom: ['band'], to: () => BAND_HASH },
  'export-songs': { backFrom: ['songs'], to: () => '' },
  'export-setlists': { backFrom: ['setlists'], to: () => SETLISTS_HASH },
  settings: { backFrom: ['songs', 'setlists', 'band'], to: () => SONGS_HASH },
  about: { backFrom: ['songs', 'setlists', 'band'], to: () => SONGS_HASH },
};

/**
 * How a screen leaves when what it was opened on is gone: its setlist deleted (Edit
 * setlist, Choose songs: going back reaches the setlist's entry, which then shows
 * the Setlists screen, so the deleted setlist's address is not shown again), or the
 * whole library reset (Settings: the Songs screen with the fresh data).
 * @type {Partial<Record<Route['screen'], Closing>>}
 */
const GONE = {
  'edit-setlist': { backFrom: ['setlist'], to: () => SETLISTS_HASH },
  'choose-songs': { backFrom: ['setlist'], to: () => SETLISTS_HASH },
  settings: { backFrom: ['songs'], to: () => SONGS_HASH },
};

/** @param {Route} route */
function idOf(route) {
  return 'id' in route && route.id !== undefined ? route.id : '';
}

/** @param {Closing | undefined} closing @param {Route} route @param {Route['screen'] | null} from @returns {Target} */
function follow(closing, route, from) {
  if (closing === undefined) return { hash: '' }; // no table row (the screens with the tab bar): the Songs screen
  const back = from !== null && (closing.backFrom === 'any' || closing.backFrom.includes(from));
  return back ? BACK : { hash: closing.to(route) };
}

/**
 * Where a screen closes to (its close or back button, Cancel, Escape, a Done that
 * ends it): back when it was opened from the screen it closes to, else that screen
 * in place of this address. A screen without a close (the ones with the
 * tab bar) shows the Songs screen.
 * @param {Route} route the shown screen's route
 * @param {Route['screen'] | null} from the screen shown before it; null when the app started with it
 * @returns {Target}
 */
export function closeTo(route, from) {
  return follow(CLOSE[route.screen], route, from);
}

/**
 * Where a screen goes when what it was opened on is gone (see GONE); the Songs
 * screen for a screen not listed there.
 * @param {Route} route
 * @param {Route['screen'] | null} from
 * @returns {Target}
 */
export function goneTo(route, from) {
  return follow(GONE[route.screen], route, from);
}

/**
 * The address shown in place of an address whose record does not exist (an unknown
 * song or setlist, a song not in the setlist): a setlist's screens show the Setlists
 * screen, play mode shows its setlist (which goes on to the Setlists screen when it
 * is gone too), a room and play mode of the guest setlist or of a room the Band screen, anything else the Songs screen ('', the start address).
 * @param {Route} route
 * @returns {string}
 */
export function missingTo(route) {
  switch (route.screen) {
    case 'setlist':
    case 'edit-setlist':
    case 'choose-songs':
      return SETLISTS_HASH;
    case 'play-setlist':
      return setlistHash(route.id);
    case 'play-guest':
    case 'play-room':
    case 'room':
      return BAND_HASH;
    default:
      return '';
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

/**
 * The address hash of play mode of the guest setlist at one of its songs.
 * @param {string} songId
 * @returns {string}
 */
export function playGuestHash(songId) {
  return `#/play/guest/${encodeURIComponent(songId)}`;
}

/**
 * The address hash of play mode of a room this device leads, at one of its songs.
 * @param {string} pin
 * @param {string} songId
 * @returns {string}
 */
export function playRoomHash(pin, songId) {
  return `#/play/room/${pin}/${encodeURIComponent(songId)}`;
}

/**
 * The address hash of the Start a room screen, with this setlist chosen.
 * @param {string} [setlistId]
 * @returns {string}
 */
export function startRoomHash(setlistId) {
  return setlistId === undefined ? '#/start-room' : `#/start-room/${encodeURIComponent(setlistId)}`;
}

/**
 * The address hash of the Join a room screen with this PIN filled in: the link to join.
 * @param {string} pin
 * @returns {string}
 */
export function joinHash(pin) {
  return `${JOIN_HASH}/${pin}`;
}

/**
 * The address hash of the screen of a room this device leads.
 * @param {string} pin
 * @returns {string}
 */
export function roomHash(pin) {
  return `#/room/${pin}`;
}
