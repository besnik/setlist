// Play mode in a live room (live-room.md, *Following in play mode*, *Switching songs*;
// T-224): keeps the shown song and the room's current song together, and shows the room —
// its button, the Follow pill, the panel, the line that it ended (components/play-room.js).
//
// - Following: every device follows when play mode opens. A member without the right to
//   switch stops with its own move and follows again only with Follow. The leader and
//   members with the right always follow: their move is the room's move.
// - Offline a move is only the device's own and changes nothing of this: once the room
//   answers again, whoever follows is shown its current song.
// - A move the room refused (the right was taken meanwhile) stays the member's own move.
// - The room ended, or the member is out of it: play mode goes on alone. The line that says
//   so stays until it is closed. Who left the room or ended it needs no line.
// - Nothing opens by itself while playing: who asks to join only changes the button.

import { closeDialogs } from './dialogs.js';
import {
  CLOSE_END_ACTION, END_ROOM_ACTION, FOLLOW_ACTION, LEAVE_ROOM_ACTION, LET_IN_ACTION, LOCK_ACTION, OPEN_ROOM_ACTION, REJECT_ACTION, RIGHT_ACTION, ROOM_BUTTON_ID,
  ROOM_CORNER_ID, ROOM_END_ID, ROOM_FOLLOW_ID, ROOM_PANEL_LIVE_ID, ROOM_PANEL_PLACE_ID, ROOM_PANEL_TITLE_ID, SWITCH_SONG_ACTION,
  followPill, roomButton, roomEndLine, roomPanel, roomPanelLive,
} from './components/play-room.js';
import { leaveRoomQuestion } from './components/member-room.js';
import { endRoomDialog } from './components/room-dialogs.js';
import { delegate } from './events.js';
import { html } from './html.js';
import { renderKeepingFocus } from './keep-focus.js';
import { askLive } from './live-question.js';
import { NEXT_MS } from './room-questions.js';

/** The class of the screen while a room is played: full screen leaves place for its button. */
const IN_ROOM = 'stage--room';
/** And while the Follow pill shows: place under the last line of the song. */
const AWAY = 'stage--away';

/**
 * @param {HTMLElement} root the drawn play mode (views/play-view.js)
 * @param {import('./play-room-link.js').FollowPlayRoom} follow
 * @param {object} play
 * @param {() => import('../domain/songs.js').Song[]} play.songs the queue
 * @param {() => number} play.index the shown song's place in it
 * @param {(target: () => number, own: boolean) => void} play.show shows another song after the
 *   moves before it, and a setlist that was replaced meanwhile; target is asked only then;
 *   own: the user's move. `shown` is called after it
 * @returns {{ shown: (own: boolean) => void, follow: () => void, stop: () => void }}
 *   shown: another song shows now; own: the user moved to it. follow: what a tap on the
 *   Follow pill does, and nothing while it does not show (the key of Open)
 */
export function startPlayRoom(root, follow, { songs, index, show }) {
  const place = (id) => /** @type {HTMLElement} */ (root.querySelector(`#${id}`));
  const holder = place(ROOM_PANEL_PLACE_ID);
  const drawn = new Map(); // place id → its markup, so only a change is rendered
  let following = true;
  let wasIn = false;
  let endClosed = false;
  let answeredAt = -Infinity;
  /** @type {string | null} */
  let refusal = null;
  const link = follow((now, refused) => {
    room = now;
    if (refused === 'not-allowed') following = false;
    else if (refused) refusal = refused;
    if (room?.canSwitch) following = true;
    if (!live()) closeDialogs(holder);
    sync();
    draw();
  });
  let room = link.now;
  sync();
  draw();

  function live() { return room !== null && room.ended === null; }
  function online() { return live() && room.connection === 'online'; }
  /** On another song by its own move: the Follow pill shows. */
  function away() { return online() && !following && room.song !== null; }

  /**
   * Shows the room's current song when this device follows it. Its setlist may have arrived
   * while the one of an older room played, so the first time the songs are read again.
   */
  function sync() {
    const arrived = live() && !wasIn;
    wasIn = live();
    const wanted = () => (online() && following && room.song !== null ? room.song : index());
    if (arrived || wanted() !== index()) show(wanted, false);
  }

  function draw() {
    root.classList.toggle(IN_ROOM, live());
    root.classList.toggle(AWAY, away());
    put(ROOM_BUTTON_ID, live() ? roomButton(room, following, 'bar') : html``);
    put(ROOM_CORNER_ID, live() ? roomButton(room, following, 'corner') : html``);
    put(ROOM_FOLLOW_ID, away() ? followPill({ song: room.song, total: songs().length }) : html``);
    put(ROOM_END_ID, room?.ended && !endClosed ? roomEndLine(room) : html``);
    // The place of the panel also holds the Leave question, which stays as it is.
    if (!live() || !panelOpen() || place(ROOM_PANEL_LIVE_ID) === null) return;
    put(ROOM_PANEL_LIVE_ID, roomPanelLive(panel()));
    // The focused control went away with what it was for (an answered request).
    if (document.activeElement === document.body) place(ROOM_PANEL_TITLE_ID).focus();
  }

  function put(id, template) {
    if (String(template) === drawn.get(id)) return;
    drawn.set(id, String(template));
    renderKeepingFocus(place(id), template);
  }

  function panel() { return { room, following, songs: songs(), refusal }; }
  function panelOpen() { return holder.querySelector('dialog[open]') !== null; }

  const open = async (_event, button) => {
    refusal = null;
    drawn.set(ROOM_PANEL_LIVE_ID, String(roomPanelLive(panel())));
    await askLive(holder, roomPanel(panel()), button);
  };
  const followAgain = () => {
    following = true;
    sync();
    draw();
  };
  const switchSong = (_event, button) => {
    const song = Number(button.getAttribute('data-item'));
    closeDialogs(holder);
    show(() => song, true);
  };
  /** A tap right after an answer is meant for the request that just went away. */
  const answer = (letIn) => (_event, button) => {
    if (performance.now() - answeredAt < NEXT_MS) return;
    answeredAt = performance.now();
    refusal = null;
    link.answer(button.getAttribute('data-item'), letIn);
    draw();
  };
  const changeRight = (_event, button) => {
    const member = online() && room.people.find(({ id }) => id === button.getAttribute('data-item'));
    if (!member) return;
    refusal = null;
    link.setRight(member.id, !member.canSwitch);
    draw();
  };
  const lock = () => {
    if (!online()) return;
    refusal = null;
    link.lock(!room.locked);
    draw();
  };
  /** A question in place of the panel; the focus goes back to the Room button. */
  const askInstead = (question) => {
    closeDialogs(holder);
    const button = root.querySelector(`.stage--full #${ROOM_CORNER_ID} button`) ?? root.querySelector(`#${ROOM_BUTTON_ID} button`);
    return askLive(holder, question, button);
  };
  const leave = async () => {
    if (await askInstead(leaveRoomQuestion(room)) === 'leave') link.leave();
  };
  const end = async () => {
    if (online() && await askInstead(endRoomDialog()) === 'end') link.end();
  };
  const stopClicks = delegate(root, 'click', {
    [OPEN_ROOM_ACTION]: open,
    [FOLLOW_ACTION]: followAgain,
    [CLOSE_END_ACTION]: () => { endClosed = true; draw(); },
    [SWITCH_SONG_ACTION]: switchSong,
    [LET_IN_ACTION]: answer(true),
    [REJECT_ACTION]: answer(false),
    [RIGHT_ACTION]: changeRight,
    [LEAVE_ROOM_ACTION]: leave,
    [LOCK_ACTION]: lock,
    [END_ROOM_ACTION]: end,
  });

  return {
    shown(own) {
      if (own && online()) {
        if (room.canSwitch) link.switchTo(index());
        else following = false;
      }
      draw();
    },
    follow() { if (away()) followAgain(); },
    stop() {
      link.stop();
      stopClicks();
      closeDialogs(holder);
      root.classList.remove(IN_ROOM, AWAY);
    },
  };
}
