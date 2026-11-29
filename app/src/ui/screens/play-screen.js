// Play mode (product spec play-mode.md): plays a queue of songs one at a time, from
// the song its address names. Two queues, each a screen of its own:
//
// - A setlist (`#/play/setlist/<id>/<song id>`): the setlist's songs that exist, in its
//   order (setlistSongs; damaged records are left out by the repository). Its own
//   screen is the Setlist screen; an unknown setlist goes on from there to the Setlists
//   screen (the Setlist screen's `missing`).
// - The song list (`#/play/songs/<song id>`, `?q=<text>` for a filtered list): the songs
//   in the Songs screen's order matching the search text (searchSongs, the one search
//   rule). Its own screen is the Songs screen, which takes the queue's search text when
//   the address is loaded (setSearch), so it shows that text also after play mode was
//   opened directly or reloaded.
//
// - A song not in the queue shows the queue's own screen (the router replaces the
//   address with `missing`).
// - Previous / Next, the arrow keys, a swipe (ui/swipe.js; not from the bars): each
//   move reads the queue again, so changes in another tab count from the next move on,
//   and steps from the shown song's place in the queue as stored now. When that song or
//   the setlist is gone, the queue's own screen shows. Moves run one after another, so
//   quick taps are never lost; a move past either end does nothing. A move replaces the
//   address in place (navigation.update: no history entry, so Back leaves play mode)
//   and renders only the song and the position: the bars stay, a focused button keeps
//   its focus, the screen lock and the font size carry over (ui/stage.js).
// - Close: ×, Escape go back when play mode was started from the queue's own screen,
//   else show that screen in place of this address (opened directly, the app never
//   leaves to the previous website). Back and the Android back gesture need no code.
// - Edit is a link to the current song's form; Save and Cancel go back to this entry
//   (screens/song-form-screen.js), which loads the song again with its changes. The
//   screen remembers the place it showed last (its address, the queue's song ids and
//   the index), so that entry still works when the song left the queue meanwhile:
//   - an edited song no longer matching the search stays in the song list's queue, at
//     its title-order place, until the user moves on; Previous and Next step from its place;
//   - a deleted song (Delete in the form goes back too) gives way to the song after it
//     in the remembered queue, else the one before it, else the queue's own screen; the
//     address is replaced, so Back still leaves play mode.
//   After a reload nothing is remembered: the rule for a song not in the queue applies.

import { getFontSize } from '../../data/settings-repository.js';
import { getSetlist } from '../../data/setlist-repository.js';
import { listSongs } from '../../data/song-repository.js';
import { setlistSongs } from '../../domain/setlists.js';
import { searchSongs } from '../../domain/song-search.js';
import { sortSongs } from '../../domain/songs.js';
import { PLAY_POSITION_ID, playPosition } from '../components/play-bar.js';
import { stageSong } from '../components/stage-song.js';
import { delegate, onKeys } from '../events.js';
import { render } from '../html.js';
import { log } from '../log.js';
import { SONGS_HASH, editSongHash, playSetlistHash, playSongsHash, setlistHash } from '../routes.js';
import { startStage } from '../stage.js';
import { onSwipe } from '../swipe.js';
import { PLAY_SONG_ID, playView } from '../views/play-view.js';

/** @typedef {import('../../domain/songs.js').Song} Song */

/**
 * What play mode needs to know about one kind of queue.
 * @typedef {object} Queue
 * @property {(route: any) => Promise<Song[] | null>} load the songs the queue is taken from,
 *   in its order, as stored now; null when the queue does not exist (an unknown setlist)
 * @property {(route: any, songs: Song[], keepId: string | null) => Song[]} pick the queue from
 *   those songs; the song `keepId` stays in it, at its place in the order, even when it does
 *   not match the search
 * @property {(route: any, songId: string) => string} hash the address of a song of the queue
 * @property {(route: any) => string} home the address of the queue's own screen
 * @property {import('../routes.js').Route['screen']} from that screen's route name: when play mode was
 *   started from it, closing goes back
 * @property {string} endLabel shown at the last song
 */

/**
 * Play mode of a setlist.
 * @returns {import('../router.js').Screen}
 */
export function createPlaySetlistScreen() {
  return createPlayScreen({
    load: ({ id }) => setlistQueue(id),
    pick: (_route, songs) => songs, // a song not in the setlist is never kept
    hash: ({ id }, songId) => playSetlistHash(id, songId),
    home: ({ id }) => setlistHash(id),
    from: 'setlist',
    endLabel: 'End of setlist',
  });
}

/**
 * Play mode of the song list.
 * @param {{ setSearch: (text: string) => void }} songsScreen takes the queue's search text
 * @returns {import('../router.js').Screen}
 */
export function createPlaySongsScreen(songsScreen) {
  return createPlayScreen({
    async load({ text }) {
      songsScreen.setSearch(text);
      const { songs } = await listSongs();
      return sortSongs(songs);
    },
    pick({ text }, songs, keepId) {
      const matching = new Set(searchSongs(songs, { text }));
      return songs.filter((song) => song.id === keepId || matching.has(song));
    },
    hash: ({ text }, songId) => playSongsHash(songId, text),
    home: () => SONGS_HASH,
    from: 'songs',
    endLabel: 'End of list',
  });
}

/**
 * @param {Queue} kind
 * @returns {import('../router.js').Screen}
 */
function createPlayScreen(kind) {
  /**
   * The place shown last: its address, the queue's song ids and the index in it.
   * @type {{ hash: string, ids: string[], index: number } | null}
   */
  let last = null;
  // The remembered place when it is the one at this route's address. Not cleared when
  // play mode is left (the Edit form leaves it): it counts only for that same address.
  const lastAt = (route) => (last?.hash === kind.hash(route, route.songId) ? last : null);

  return {
    // A song not in the queue shows the queue's own screen; at the place shown last
    // (the song was deleted from its edit form), the song after it in the remembered
    // queue shows, else the one before it. When that one is gone too, its own load
    // fails and this ends at the queue's own screen (it is not the place shown last).
    missing(route) {
      const at = lastAt(route);
      const neighbour = at && (at.ids[at.index + 1] ?? at.ids[at.index - 1]);
      return neighbour ? kind.hash(route, neighbour) : kind.home(route);
    },

    // null when the queue does not exist or the song is not in it
    async load(route) {
      const [songs, fontSize] = await Promise.all([kind.load(route), getFontSize()]);
      const queue = songs && kind.pick(route, songs, lastAt(route) ? route.songId : null);
      const index = queue?.findIndex((song) => song.id === route.songId) ?? -1;
      return index === -1 ? null : { route, queue, index, fontSize };
    },

    show(root, /** @type {{ route: any, queue: Song[], index: number, fontSize: number }} */ data, navigation) {
      const { route } = data;
      const { endLabel } = kind;
      let { queue, index } = data;
      const remember = () => {
        last = { hash: kind.hash(route, queue[index].id), ids: queue.map((song) => song.id), index };
      };
      remember();
      render(root, playView(queue[index], place(queue, index, endLabel), data.fontSize));
      window.scrollTo(0, 0);
      const stage = startStage(root, data.fontSize);

      const close = navigation.from === kind.from ? navigation.back : () => navigation.replace(kind.home(route));
      let shown = true;

      // One move: from the shown song's place in the queue as stored now.
      const go = async (step) => {
        const songs = await kind.load(route);
        if (!shown) return;
        const fresh = songs && kind.pick(route, songs, queue[index].id);
        const at = fresh?.findIndex((song) => song.id === queue[index].id) ?? -1;
        if (at === -1) {
          navigation.replace(kind.home(route)); // the song or the setlist is gone
          return;
        }
        const target = at + step;
        // No song in that direction. A tap on a faded button still reads the queue: a song
        // added meanwhile in another tab is moved to, as the queue is stored now.
        if (target < 0 || target >= fresh.length) return;
        const { id } = fresh[target];
        if (!navigation.update(kind.hash(route, id))) return;
        // The queue at the new place: a kept song that no longer matches leaves it.
        queue = kind.pick(route, songs, id);
        index = queue.findIndex((song) => song.id === id);
        remember();
        showPlace(root, place(queue, index, endLabel), queue[index], stage.fontSize());
      };

      // Moves run one after another; a failed one is logged and the next still runs.
      let moving = Promise.resolve();
      const move = (step) => () => {
        moving = moving.then(() => go(step)).catch((error) => log.error('Could not move to another song', error));
      };

      const stops = [
        delegate(root, 'click', {
          'close-stage': close,
          'previous-song': move(-1),
          'next-song': move(1),
        }),
        onKeys(document, { Escape: close, ArrowLeft: move(-1), ArrowRight: move(1) }),
        onSwipe(root, { left: move(1), right: move(-1), ignore: '.stage-bar, .play-bar' }),
        stage.stop,
      ];
      return () => {
        shown = false;
        stops.forEach((stop) => stop());
      };
    },
  };
}

// The setlist's queue as stored now, or null when the setlist does not exist.
async function setlistQueue(id) {
  const [setlist, { songs }] = await Promise.all([getSetlist(id), listSongs()]);
  return setlist && setlistSongs(setlist, songs);
}

/**
 * Where the song at `index` is in the queue.
 * @param {Song[]} queue
 * @param {number} index
 * @param {string} endLabel
 * @returns {import('../components/play-bar.js').PlayPlace}
 */
function place(queue, index, endLabel) {
  const next = queue[index + 1];
  return { index, total: queue.length, nextTitle: next ? next.title : null, endLabel };
}

// Shows the song and its place in the queue, scrolled to the top: the song part, the Edit
// link, the position block and the two buttons. The bars stay, so a focused button
// keeps its focus.
function showPlace(root, at, song, fontSize) {
  render(/** @type {HTMLElement} */ (root.querySelector(`#${PLAY_SONG_ID}`)), stageSong(song, fontSize));
  root.querySelector('.stage-bar a.stage-button')?.setAttribute('href', editSongHash(song.id));
  render(/** @type {HTMLElement} */ (root.querySelector(`#${PLAY_POSITION_ID}`)), playPosition(at));
  root.querySelector('[data-action="previous-song"]').setAttribute('aria-disabled', String(at.index === 0));
  root.querySelector('[data-action="next-song"]').setAttribute('aria-disabled', String(at.index === at.total - 1));
  window.scrollTo(0, 0);
}
