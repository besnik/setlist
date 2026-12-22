// The queues play mode can play (product specs play-mode.md, The play queue; live-room.md,
// Following in play mode): what differs between them, by the screen its address names;
// everything else is the one play screen (ui/screens/play-screen.js). A setlist of the
// library, and the guest setlist received from a live room, whose songs are read-only.

import { getGuestSetlist, setGuestSongTranspose } from '../data/guest-setlist-repository.js';
import { getSetlist } from '../data/setlist-repository.js';
import { listSongs, setSongTranspose } from '../data/song-repository.js';
import { GUEST_SETLIST_ID } from '../domain/guest-setlist.js';
import { setlistSongs } from '../domain/setlists.js';
import { playGuestHash, playSetlistHash } from './routes.js';

/** @typedef {import('../domain/songs.js').Song} Song */
/** @typedef {import('./routes.js').Route} Route */

/**
 * @typedef {object} PlayQueue
 * @property {(route: Route) => Promise<Song[] | null>} load the songs in order as stored
 *   now; null when the setlist does not exist
 * @property {(route: Route, songId: string) => string} hash the address of a song in the queue
 * @property {(route: Route) => string} placeId whose place play mode remembers (setResume)
 * @property {(songId: string, shift: number) => Promise<Song | null>} saveTranspose
 * @property {boolean} editable whether the songs can be edited (the Edit button)
 */

/** @type {Record<'play-setlist' | 'play-guest', PlayQueue>} */
export const PLAY_QUEUES = {
  'play-setlist': {
    load: async ({ id }) => {
      const [setlist, { songs }] = await Promise.all([getSetlist(id), listSongs()]);
      return setlist && setlistSongs(setlist, songs);
    },
    hash: ({ id }, songId) => playSetlistHash(id, songId),
    placeId: ({ id }) => id,
    saveTranspose: setSongTranspose,
    editable: true,
  },
  'play-guest': {
    load: async () => (await getGuestSetlist())?.songs ?? null,
    hash: (_route, songId) => playGuestHash(songId),
    placeId: () => GUEST_SETLIST_ID,
    saveTranspose: setGuestSongTranspose,
    editable: false,
  },
};
