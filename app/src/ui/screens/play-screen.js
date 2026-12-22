// Play mode of a setlist (product spec play-mode.md): plays the setlist's songs (the
// queue) one at a time, from the song its address names (`#/play/setlist/<id>/<song id>`).
//
// - The guest setlist of a live room (`#/play/guest/<song id>`, live-room.md) plays the
//   same way. What differs — the stored songs, the addresses, the remembered place, where a
//   transposition is saved, no Edit — is in ui/play-queues.js; the Band screen takes the
//   place of the Setlist screen below (routes.js, missingTo and closeTo).
// - Queue: the setlist's songs that exist, in its order (setlistSongs; damaged records
//   are left out by the repository). A song not in the queue shows the Setlist screen
//   (the router replaces the address with `missing`); the Setlist screen itself goes on
//   to the Setlists screen when the setlist does not exist.
// - Previous / Next, the arrow keys, a swipe (ui/swipe.js; not from the bars): each
//   move reads the queue again, so changes in another tab count from the next move on,
//   and steps from the shown song's place in the queue as stored now. When that song or
//   the setlist is gone, the Setlist screen shows. Moves run one after another, so
//   quick taps are never lost; a move past either end does nothing. A move replaces the
//   address in place (navigation.update: no history entry, so Back leaves play mode)
//   and renders only the song and the position: the bars stay, a focused button keeps
//   its focus, the screen lock and the font size carry over (ui/stage.js).
// - Close: ×, Escape go back when play mode was started from the Setlist screen, else
//   show the Setlist screen in place of this address (opened directly, the app never
//   leaves to the previous website). Back and the Android back gesture need no code.
// - Continue (play-mode.md): each song shown (also the first, also after a move) is stored
//   as the setlist's place (setResume). Nothing is cleared when play mode is left: the
//   Setlist screen ignores a place on the first or the last song (domain/resume.js).
//   A storage that refuses is no reason to stop playing: the failure is logged.
// - Transpose (songs.md, Transpose): the key chip and the transpose panel of the Song
//   view (ui/transpose.js); the panel is closed whenever another song shows, and a
//   swipe that starts on it does not move. The transposed song is kept in the queue.
//   The song part (ui/stage.js) holds the song shown and the open panel.
// - Chords the app cannot read (songs.md, T-101) are marked as in the Song view; play
//   mode has no warning chip and no panel.
// - Video (play-mode.md, Content; T-095): read with the other preferences when the entry
//   loads. When Show videos in play mode is on, the song's video block follows the song
//   part (ui/video.js does the tap and the connection); a move renders it again, so a
//   playing video stops and the new song shows the box. Off, nothing of the video shows.
// - Full screen (play-mode.md, Full screen; T-153): read with the other preferences;
//   ui/full-screen.js turns it on and off (the toggles; Escape leaves it before it
//   closes). The corner buttons (components/play-bar.js) have the play bar's actions and
//   are updated with it on a move; a swipe does not start on them.
// - Edit is a link to the current song's form; Save and Cancel go back to this entry
//   (screens/song-form-screen.js), which loads the song again with its changes. The
//   screen remembers the place it showed last (its address, the queue's song ids and
//   the index), so a deleted song (Delete in the form goes back too) gives way to the
//   song after it in the remembered queue, else the one before it, else the Setlist
//   screen (songAfterDelete in domain/setlists.js); the address is replaced, so Back
//   still leaves play mode. After a reload nothing is remembered: the rule for a song
//   not in the queue applies.

import {
  getChordNotation, getColumns, getFontSize, getPlayFullScreen, getPlayVideo, setPlayFullScreen, setResume,
} from '../../data/settings-repository.js';
import { songAfterDelete } from '../../domain/setlists.js';
import { PLAY_CORNER_POSITION_ID, PLAY_POSITION_ID, playButtonsDisabled, playPosition, positionText } from '../components/play-bar.js';
import { stageSong } from '../components/stage-song.js';
import { delegate, onKeys } from '../events.js';
import { startFullScreen } from '../full-screen.js';
import { render } from '../html.js';
import { log } from '../log.js';
import { PLAY_QUEUES } from '../play-queues.js';
import { editSongHash, missingTo } from '../routes.js';
import { startSongPart, startStage } from '../stage.js';
import { onSwipe } from '../swipe.js';
import { startTranspose } from '../transpose.js';
import { startVideo } from '../video.js';
import { PLAY_SONG_ID, PLAY_VIDEO_ID, playVideoBlock, playView } from '../views/play-view.js';

/** @typedef {import('../../domain/songs.js').Song} Song */
/** @typedef {Extract<import('../routes.js').Route, { screen: 'play-setlist' | 'play-guest' }>} PlayRoute */

const END_LABEL = 'End of setlist';

/** @returns {import('../router.js').Screen} */
export function createPlayScreen() {
  /**
   * The place shown last: its address, the queue's song ids and the index in it.
   * @type {{ hash: string, ids: string[], index: number } | null}
   */
  let last = null;
  // The remembered place when it is the one at this route's address. Not cleared when
  // play mode is left (the Edit form leaves it): it counts only for that same address.
  const lastAt = (route) => (last?.hash === PLAY_QUEUES[route.screen].hash(route, route.songId) ? last : null);

  return {
    // A song not in the queue shows the Setlist screen; in an editable queue at the place
    // shown last (the song was deleted from its edit form), the song after it in the remembered queue
    // shows, else the one before it. When that one is gone too, its own load fails and
    // this ends at the Setlist screen (it is not the place shown last).
    missing(route) {
      const at = PLAY_QUEUES[route.screen].editable && lastAt(route);
      const neighbour = at && songAfterDelete(at.ids, at.index);
      return neighbour ? PLAY_QUEUES[route.screen].hash(route, neighbour) : missingTo(route);
    },

    // null when the setlist does not exist or the song is not in its queue
    async load(route) {
      const [queue, fontSize, columns, playVideo, notation, fullScreen] = await Promise.all([
        PLAY_QUEUES[route.screen].load(route), getFontSize(), getColumns(), getPlayVideo(), getChordNotation(), getPlayFullScreen(),
      ]);
      const index = queue?.findIndex((song) => song.id === route.songId) ?? -1;
      return index === -1 ? null : { route, queue, index, fontSize, columns, playVideo, notation, fullScreen };
    },

    show(root, /** @type {{ route: PlayRoute, queue: Song[], index: number, fontSize: number, columns: import('../../domain/columns.js').ColumnsChoice, playVideo: boolean, notation: import('../../domain/chord-notation.js').ChordNotation, fullScreen: boolean }} */ data, navigation) {
      const { route } = data;
      const { load, hash, placeId, saveTranspose, editable } = PLAY_QUEUES[route.screen];
      let { queue, index } = data;
      const remember = () => {
        last = { hash: hash(route, queue[index].id), ids: queue.map((song) => song.id), index };
        setResume(placeId(route), queue[index].id).catch((error) => log.error('Could not remember the place in the setlist', error));
      };
      remember();
      render(root, playView({ ...data, song: queue[index], place: place(queue, index), editable }));
      window.scrollTo(0, 0);
      const stage = startStage(root, data.fontSize, data.columns);

      let shown = true;
      const part = startSongPart(root, {
        song: queue[index],
        part: () => root.querySelector(`#${PLAY_SONG_ID}`),
        view: (song, header) => stageSong(song, stage.fontSize(), { header, notation: data.notation }),
        layout: stage.layout,
        saved: (song) => {
          queue = queue.map((item) => (item.id === song.id ? song : item));
        },
        gone: () => { if (shown) navigation.replace(missingTo(route)); },
      });

      // One move: from the shown song's place in the queue as stored now.
      const go = async (step) => {
        const fresh = await load(route);
        if (!shown) return;
        const at = fresh?.findIndex((song) => song.id === queue[index].id) ?? -1;
        if (at === -1) {
          navigation.replace(missingTo(route)); // the song or the setlist is gone
          return;
        }
        const target = at + step;
        // No song in that direction. A tap on a faded button still reads the queue: a song
        // added meanwhile in another tab is moved to, as the queue is stored now.
        if (target < 0 || target >= fresh.length) return;
        if (!navigation.update(hash(route, fresh[target].id))) return;
        queue = fresh;
        index = target;
        remember();
        showPlace(root, place(queue, index), queue[index], stage.fontSize(), data);
        part.show(queue[index]);
        stage.layout(); // the new song may fit another number of columns
      };

      // Moves run one after another; a failed one is logged and the next still runs.
      let moving = Promise.resolve();
      const move = (step) => () => {
        moving = moving.then(() => go(step)).catch((error) => log.error('Could not move to another song', error));
      };

      const fullScreen = startFullScreen(root, data.fullScreen, {
        save: setPlayFullScreen,
        offFocus: () => root.querySelector('.stage-bar [data-action="toggle-full-screen"]'),
      });
      const stops = [
        delegate(root, 'click', {
          'close-stage': navigation.close,
          'previous-song': move(-1),
          'next-song': move(1),
        }),
        // Escape leaves full screen first, and closes play mode only when it is off.
        onKeys(document, { Escape: () => fullScreen.leave() || navigation.close(), ArrowLeft: move(-1), ArrowRight: move(1) }),
        onSwipe(root, { left: move(1), right: move(-1), ignore: '.stage-bar, .play-bar, .play-corners, .full-screen-corner, .transpose-panel' }),
        fullScreen.stop,
        startTranspose(root, part, saveTranspose),
        startVideo(root, part.song),
        part.stop,
        stage.stop,
      ];
      return () => {
        shown = false;
        stops.forEach((stop) => stop());
      };
    },
  };
}

/**
 * Where the song at `index` is in the queue.
 * @param {Song[]} queue
 * @param {number} index
 * @returns {import('../components/play-bar.js').PlayPlace}
 */
function place(queue, index) {
  const next = queue[index + 1];
  return { index, total: queue.length, nextTitle: next ? next.title : null, endLabel: END_LABEL };
}

// Shows the song and its place in the queue, scrolled to the top: the song part, its video
// block (when the setting is on), the Edit link (a guest setlist has none), the position block, the position in the
// corners and the buttons (of the play bar and of the corners). The bars stay, so a focused button
// keeps its focus.
function showPlace(root, at, song, fontSize, { playVideo, notation }) {
  render(/** @type {HTMLElement} */ (root.querySelector(`#${PLAY_SONG_ID}`)), stageSong(song, fontSize, { notation }));
  render(/** @type {HTMLElement} */ (root.querySelector(`#${PLAY_VIDEO_ID}`)), playVideoBlock(song, playVideo, navigator.onLine));
  root.querySelector('.stage-bar a.stage-button')?.setAttribute('href', editSongHash(song.id));
  render(/** @type {HTMLElement} */ (root.querySelector(`#${PLAY_POSITION_ID}`)), playPosition(at));
  root.querySelector(`#${PLAY_CORNER_POSITION_ID}`).textContent = positionText(at);
  const disabled = playButtonsDisabled(at);
  for (const button of root.querySelectorAll('[data-action="previous-song"]')) button.setAttribute('aria-disabled', String(disabled.previous));
  for (const button of root.querySelectorAll('[data-action="next-song"]')) button.setAttribute('aria-disabled', String(disabled.next));
  window.scrollTo(0, 0);
}
