// The Band screen (product spec live-room.md, Band tab, M300): shows the Live room card;
// while the screen is shown, its offline line follows the connection (navigator.onLine
// and the online / offline events). The screen keeps its scroll position while the app
// is open, as the other tabs' screens do; the tab bar switches screens (ui/tabs.js).
// Start a room asks for the band access key first when the device keeps none (T-220);
// while offline it opens nothing. Then the Start a room screen (ui/start-room.js, T-222).
// The rooms this device leads (T-222) are followed while the screen is shown: each block
// says who is in and who wants to join; the answer is given on the room's screen.
// The room it is in as a member (T-223) is followed the same way, with the setlist it
// brought (ui/guest-room.js); Leave room asks first.
// The guest setlist (T-221): Play is a link to play mode, whose close comes back here;
// Save to my library imports it, with the import's question and result (ui/library-import.js,
// T-226), and the card stays; Remove asks first and then shows the screen again without it. A failed remove changes
// nothing and reaches the app's one error message (ui/error-notice.js).
// Keys (keyboard-and-pedal.md, *Live room*): after play mode closed by a key, its Play is
// marked, and stays so when the room ends and Play moves to the guest setlist's card. Back
// goes to the tab on the left (ui/tabs.js).
// The More menu opens Settings and About Setlist (ui/library-actions.js, T-297).

import { removeGuestSetlist } from '../../data/guest-setlist-repository.js';
import { listLedRooms } from '../../data/led-rooms-repository.js';
import { followLedRoom } from '../../data/room/led-room-connections.js';
import { leaveMemberRoom } from '../../data/room/member-room-connection.js';
import { dialog } from '../components/dialog.js';
import { REMOVE_GUEST_ACTION, SAVE_GUEST_ACTION, removeGuestQuestion } from '../components/guest-setlist.js';
import { guestWords } from '../components/import-message.js';
import { CANCEL_JOIN_ACTION, LEAVE_ROOM_ACTION, leaveRoomQuestion } from '../components/member-room.js';
import { closeDialogs } from '../dialogs.js';
import { delegate } from '../events.js';
import { followGuestRoom, loadGuest } from '../guest-room.js';
import { render } from '../html.js';
import { focusKeeper, renderKeepingFocus } from '../keep-focus.js';
import { onCommands } from '../keys.js';
import { ledRoomContinueId } from '../led-room-place.js';
import { moreMenuActions } from '../library-actions.js';
import { saveToLibrary } from '../library-import.js';
import { markPlayedLink } from '../list-keys.js';
import { askLive } from '../live-question.js';
import { BAND_HASH, JOIN_HASH } from '../routes.js';
import { openStartRoom } from '../start-room.js';
import { tabActions, tabCommands } from '../tabs.js';
import {
  BAND_ENDED_ID, BAND_GUEST_ID, BAND_OFFLINE_ID, BAND_QUESTION_ID, BAND_ROOMS_ID, JOIN_ROOM_ACTION, START_ROOM_ACTION,
  bandGuest, bandRooms, bandView, endedLine, offlineLine,
} from '../views/band-view.js';

/** The lines with a place of their own. */
const LINES = /** @type {const} */ ([[BAND_ENDED_ID, ({ member }) => endedLine(member)], [BAND_OFFLINE_ID, offlineLine]]);

/** @typedef {{ kept: import('../guest-room.js').KeptGuest, ledRooms: import('../led-room-place.js').LedRoomPlace[] }} BandData */

/** @returns {import('../router.js').Screen} */
export function createBandScreen() {
  let scroll = 0;

  return {
    /** @returns {Promise<BandData>} */
    async load() {
      const [kept, rooms] = await Promise.all([loadGuest(), listLedRooms()]);
      return { kept, ledRooms: await Promise.all(rooms.map(async (room) => ({ room, continueId: await ledRoomContinueId(room) }))) };
    },

    show(root, /** @type {BandData} */ { kept, ledRooms }, navigation) {
      const part = (id) => /** @type {HTMLElement} */ (root.querySelector(`#${id}`));
      // An ended room stays, saying so, until the screen is shown again.
      const rooms = ledRooms.map(({ room, continueId }) => {
        const shown = { room, continueId, state: /** @type {import('../../data/room/led-room-connections.js').LedRoomState} */ (/** @type {unknown} */ (null)), stop: () => {} };
        return Object.assign(shown, followLedRoom(room, (state) => {
          shown.state = state;
          drawRooms();
          drawLines();
        }));
      });
      const followed = followGuestRoom(kept, (now) => {
        mine = now;
        // Play of the guest setlist moves between the two places, and the focus with it: the
        // card is drawn first, so Play is there before the room's block lets it go.
        const keepFocus = focusKeeper(document.activeElement);
        renderKeepingFocus(part(BAND_GUEST_ID), bandGuest({ ...mine, now: new Date() }));
        drawRooms();
        keepFocus();
        drawLines();
      });
      let mine = followed.now;
      let isShown = true;
      render(root, bandView({ ...mine, rooms, online: navigator.onLine, now: new Date() }));
      window.scrollTo(0, scroll);
      markPlayedLink(root, navigation);
      const shownLines = new Map(LINES.map(([id, line]) => [id, String(line({ online: navigator.onLine, member: mine.member, rooms }))]));

      function drawRooms() {
        const place = part(BAND_ROOMS_ID);
        const focused = place.contains(document.activeElement);
        renderKeepingFocus(place, bandRooms({ ...mine, rooms }));
        // The focused control went away with its room (Leave room, Cancel).
        if (focused && document.activeElement === document.body) /** @type {HTMLElement} */ (place.querySelector('a, button')).focus();
      }
      /** Only a new line is written, so a screen reader says it once. */
      function drawLines() {
        for (const [id, lineOf] of LINES) {
          const line = lineOf({ online: navigator.onLine, member: mine.member, rooms });
          if (String(line) !== shownLines.get(id)) render(part(id), line);
          shownLines.set(id, String(line));
        }
      }
      window.addEventListener('online', drawLines);
      window.addEventListener('offline', drawLines);

      const ask = (template, button) => askLive(part(BAND_QUESTION_ID), template, button);
      const leave = async (_event, button) => {
        if (await ask(leaveRoomQuestion(mine.member), button) === 'leave') leaveMemberRoom();
      };
      const join = () => {
        if (navigator.onLine) navigation.open(JOIN_HASH);
      };
      const start = async (_event, button) => {
        if (navigator.onLine) await openStartRoom(button, navigation);
      };
      let saving = false; // a second tap before the first dialog shows
      const saveGuest = async (_event, button) => {
        if (saving) return;
        saving = true;
        const { setlist, songs } = mine.guest;
        const askHere = async (question) => (isShown ? ask(dialog({ id: 'save-guest-setlist-dialog', ...question }), button) : null);
        try {
          await saveToLibrary({ songs, setlists: [setlist], damaged: { songs: 0, setlists: 0 } }, { words: guestWords(), ask: askHere });
        } finally {
          saving = false;
        }
      };
      const removeGuest = async (_event, button) => {
        const asked = mine.guest;
        if (await ask(removeGuestQuestion(asked), button) !== 'remove') return;
        if (mine.guest?.receivedAt !== asked.receivedAt) return; // a new one arrived meanwhile
        await removeGuestSetlist();
        if (root.contains(part(BAND_ROOMS_ID))) await navigation.replace(BAND_HASH);
      };
      const stopKeys = onCommands(document, tabCommands(navigation));
      const stop = delegate(root, 'click', {
        ...tabActions(navigation),
        ...moreMenuActions(navigation),
        [JOIN_ROOM_ACTION]: join,
        [START_ROOM_ACTION]: start,
        [CANCEL_JOIN_ACTION]: leaveMemberRoom,
        [LEAVE_ROOM_ACTION]: leave,
        [SAVE_GUEST_ACTION]: saveGuest,
        [REMOVE_GUEST_ACTION]: removeGuest,
      });
      return () => {
        isShown = false;
        scroll = window.scrollY;
        window.removeEventListener('online', drawLines);
        window.removeEventListener('offline', drawLines);
        rooms.forEach((room) => room.stop());
        followed.stop();
        closeDialogs(root);
        stopKeys();
        stop();
      };
    },
  };
}
