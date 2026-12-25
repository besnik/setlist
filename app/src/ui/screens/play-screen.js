// Play mode of a setlist (product spec play-mode.md): plays the setlist's songs (the
// queue) one at a time, from the song its address names (`#/play/setlist/<id>/<song id>`).
//
// - The guest setlist of a live room (`#/play/guest/<song id>`, live-room.md) plays the
//   same way. What differs — the stored songs, the addresses, the remembered place, where a
//   transposition is saved, no Edit — is in ui/play-queues.js; the Band screen takes the
//   place of the Setlist screen below (routes.js, missingTo and closeTo).
// - A setlist played in a live room, as its leader (`#/play/room/<PIN>/<song id>`) or a
//   member, also moves with the room: ui/play-room.js asks for the room's song through the
//   same line of moves and hears of the user's own ones.
// - Queue: the setlist's songs that exist, in its order (setlistSongs; damaged records
//   are left out by the repository). A song not in the queue shows the Setlist screen
//   (the router replaces the address with `missing`); the Setlist screen itself goes on
//   to the Setlists screen when the setlist does not exist.
// - Previous / Next, their keys (ui/keys.js), a swipe (ui/swipe.js; not from the bars): each
//   move reads the queue again, so changes in another tab count from the next move on,
//   and steps from the shown song's place in the queue as stored now. When that song or
//   the setlist is gone, the Setlist screen shows. Moves run one after another, so
//   quick taps are never lost; a move past either end does nothing. A move replaces the
//   address in place (navigation.update: no history entry, so Back leaves play mode)
//   and renders only the song and the position: the bars stay, a focused button keeps
//   its focus, the screen lock and the font size carry over (ui/stage.js).
// - Open (Enter): Follow in a live room while it shows (ui/play-room.js), else nothing.
// - Close: ×, the keys of Back and Escape go back when play mode was started from the Setlist screen, else
//   show the Setlist screen in place of this address (opened directly, the app never
//   leaves to the previous website). Back and the Android back gesture need no code.
// - Continue (play-mode.md): each song shown (also the first, also after a move) is stored
//   as the setlist's place (setResume). Nothing is cleared when play mode is left: the
//   Setlist screen offers no Continue on the first or the last song, but its keys start
//   there (domain/resume.js).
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
import { delegate } from '../events.js';
import { startFullScreen } from '../full-screen.js';
import { render } from '../html.js';
import { onCommands } from '../keys.js';
import { log } from '../log.js';
import { PLAY_QUEUES } from '../play-queues.js';
import { startPlayRoom } from '../play-room.js';
import { editSongHash, missingTo } from '../routes.js';
import { startSongPart, startStage } from '../stage.js';
import { onSwipe } from '../swipe.js';
import { t } from '../texts.js';
import { startTranspose } from '../transpose.js';
import { startVideo } from '../video.js';
import { PLAY_SONG_ID, PLAY_VIDEO_ID, playVideoBlock, playView } from '../views/play-view.js';

/** @typedef {import('../../domain/songs.js').Song} Song */
/** @typedef {Extract<import('../routes.js').Route, { screen: 'play-setlist' | 'play-guest' | 'play-room' }>} PlayRoute */

/**
 * @param {{ onPlay: (setlistId: string) => void }} options onPlay: a setlist of the library is played
 * @returns {import('../router.js').Screen}
 */
export function createPlayScreen({ onPlay }) {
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
      const [loaded, fontSize, columns, playVideo, notation, fullScreen] = await Promise.all([
        PLAY_QUEUES[route.screen].load(route), getFontSize(), getColumns(), getPlayVideo(), getChordNotation(), getPlayFullScreen(),
      ]);
      const index = loaded?.songs.findIndex((song) => song.id === route.songId) ?? -1;
      return index === -1 ? null : { route, loaded, index, fontSize, columns, playVideo, notation, fullScreen };
    },

    show(root, /** @type {{ route: PlayRoute, loaded: import('../play-queues.js').LoadedQueue, index: number, fontSize: number, columns: import('../../domain/columns.js').ColumnsChoice, playVideo: boolean, notation: import('../../domain/chord-notation.js').ChordNotation, fullScreen: boolean }} */ data, navigation) {
      const { route, loaded } = data;
      const { load, fixed, hash, placeId, saveTranspose, editable } = PLAY_QUEUES[route.screen];
      let { index } = data;
      let queue = loaded.songs;
      const remember = () => {
        last = { hash: hash(route, queue[index].id), ids: queue.map((song) => song.id), index };
        setResume(placeId(route), queue[index].id).catch((error) => log.error('Could not remember the place in the setlist', error));
      };
      remember();
      if (route.screen === 'play-setlist') onPlay(route.id);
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

      /** @type {ReturnType<typeof startPlayRoom> | null} the live room it is played in */
      let room = null;

      // One move, in the queue as stored now: `targetIn` gives the place to show there, or
      // null when what it counts from is gone. `own`: the user's move, not the room's.
      const go = async (targetIn, own) => {
        const fresh = fixed ? queue : (await load(route))?.songs;
        if (!shown) return;
        const target = fresh ? targetIn(fresh) : null;
        if (target === null) {
          navigation.replace(missingTo(route)); // the song or the setlist is gone
          return;
        }
        // No song in that direction. A tap on a faded button still reads the queue: a song
        // added meanwhile in another tab is moved to, as the queue is stored now.
        if (target < 0 || target >= fresh.length) return;
        if (target === index && JSON.stringify(fresh) === JSON.stringify(queue)) return; // shown already
        if (!navigation.update(hash(route, fresh[target].id))) return;
        queue = fresh;
        index = target;
        remember();
        showPlace(root, place(queue, index), queue[index], stage.fontSize(), data);
        part.show(queue[index]);
        stage.layout(); // the new song may fit another number of columns
        room?.shown(own);
      };
      // From the shown song's place in the queue as stored now.
      const stepBy = (step) => (fresh) => {
        const at = fresh.findIndex((song) => song.id === queue[index].id);
        return at === -1 ? null : at + step;
      };

      // Moves run one after another; a failed one is logged and the next still runs.
      let moving = Promise.resolve();
      const goNext = (targetIn, own) => {
        moving = moving.then(() => go(targetIn, own)).catch((error) => log.error('Could not move to another song', error));
      };
      const move = (step) => () => goNext(stepBy(step), true);
      // Escape leaves full screen first; the other keys of Back close play mode at once.
      const escape = () => fullScreen.leave() || navigation.close();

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
        onCommands(document, { previous: move(-1), next: move(1), open: () => room?.follow(), back: navigation.close, escape }),
        onSwipe(root, { left: move(1), right: move(-1), ignore: '.stage-bar, .play-bar, .play-corners, .full-screen-corner, .transpose-panel, .room-end, .room-corner, .room-follow, .dialog' }),
        fullScreen.stop,
        startTranspose(root, part, (songId, shift) => saveTranspose(songId, shift, loaded)),
        startVideo(root, part.song),
        part.stop,
        stage.stop,
      ];
      if (loaded.followRoom) {
        room = startPlayRoom(root, loaded.followRoom, { songs: () => queue, index: () => index, show: goNext });
        stops.push(room.stop);
      }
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
  return { index, total: queue.length, nextTitle: next ? next.title : null, endLabel: t('play.end') };
}

// Shows the song and its place in the queue, scrolled to the top: the song part, its video
// block (when the setting is on), the Edit link (a setlist of a live room has none), the position block, the position in the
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
