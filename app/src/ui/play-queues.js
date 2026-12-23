// The queues play mode can play (product specs play-mode.md, The play queue; live-room.md,
// Following in play mode): what differs between them, by the screen its address names;
// everything else is the one play screen (ui/screens/play-screen.js). A setlist of the
// library, the guest setlist received from a live room and the setlist of a room this
// device leads; the songs of the last two are read-only, and the room they are played in
// is ui/play-room-link.js.

import { getGuestSetlist, setGuestSongTranspose } from '../data/guest-setlist-repository.js';
import { getLedRoom, setLedSongTranspose } from '../data/led-rooms-repository.js';
import { getSetlist } from '../data/setlist-repository.js';
import { listSongs, setSongTranspose } from '../data/song-repository.js';
import { GUEST_SETLIST_ID } from '../domain/guest-setlist.js';
import { ledRoomPlaceId } from '../domain/led-room.js';
import { setlistSongs } from '../domain/setlists.js';
import { followGuestPlayRoom, followLedPlayRoom } from './play-room-link.js';
import { playGuestHash, playRoomHash, playSetlistHash } from './routes.js';

/** @typedef {import('../domain/songs.js').Song} Song */
/** @typedef {import('./routes.js').Route} Route */

/**
 * @typedef {object} LoadedQueue
 * @property {Song[]} songs
 * @property {import('./play-room-link.js').FollowPlayRoom} [followRoom] starts to follow the live room it is played in
 * @property {import('../domain/led-room.js').LedRoom} [ledRoom]
 */

/**
 * @typedef {object} PlayQueue
 * @property {(route: Route) => Promise<LoadedQueue | null>} load the songs in order as stored
 *   now; null when the setlist does not exist
 * @property {boolean} [fixed] the songs never change while they are played: a move reads
 *   nothing. The leader plays on after the room ended and is forgotten
 * @property {(route: Route, songId: string) => string} hash the address of a song in the queue
 * @property {(route: Route) => string} placeId whose place play mode remembers (setResume)
 * @property {(songId: string, shift: number, loaded: LoadedQueue) => Promise<Song | null>} saveTranspose
 * @property {boolean} editable whether the songs can be edited (the Edit button)
 */

/** @type {Record<'play-setlist' | 'play-guest' | 'play-room', PlayQueue>} */
export const PLAY_QUEUES = {
  'play-setlist': {
    load: async ({ id }) => {
      const [setlist, { songs }] = await Promise.all([getSetlist(id), listSongs()]);
      return setlist && { songs: setlistSongs(setlist, songs) };
    },
    hash: ({ id }, songId) => playSetlistHash(id, songId),
    placeId: ({ id }) => id,
    saveTranspose: setSongTranspose,
    editable: true,
  },
  'play-guest': {
    load: async () => {
      const guest = await getGuestSetlist();
      return guest && { songs: guest.songs, followRoom: followGuestPlayRoom };
    },
    hash: (_route, songId) => playGuestHash(songId),
    placeId: () => GUEST_SETLIST_ID,
    saveTranspose: setGuestSongTranspose,
    editable: false,
  },
  'play-room': {
    load: async ({ pin }) => {
      const ledRoom = await getLedRoom(pin);
      return ledRoom && { songs: ledRoom.songs, ledRoom, followRoom: (onChange) => followLedPlayRoom(ledRoom, onChange) };
    },
    fixed: true,
    hash: ({ pin }, songId) => playRoomHash(pin, songId),
    placeId: ({ pin }) => ledRoomPlaceId(pin),
    saveTranspose: (songId, shift, { ledRoom }) => setLedSongTranspose(ledRoom, songId, shift),
    editable: false,
  },
};
