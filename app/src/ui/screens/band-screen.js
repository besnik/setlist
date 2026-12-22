// The Band screen (product spec live-room.md, Band tab, M300): shows the Live room card;
// while the screen is shown, its offline line follows the connection (navigator.onLine
// and the online / offline events). The screen keeps its scroll position while the app
// is open, as the other tabs' screens do; the tab bar switches screens (ui/tabs.js).
// Start a room asks for the band access key first when the device keeps none (T-220);
// while offline it opens nothing. Then the Start a room screen (ui/start-room.js, T-222).
// The rooms this device leads (T-222) are followed while the screen is shown: each block
// says who is in and who wants to join; the answer is given on the room's screen.
// The guest setlist (T-221): Play is a link to play mode, whose close comes back here;
// Remove asks first and then shows the screen again without it. A failed remove changes
// nothing and reaches the app's one error message (ui/error-notice.js).

import { getGuestSetlist, removeGuestSetlist } from '../../data/guest-setlist-repository.js';
import { listLedRooms } from '../../data/led-rooms-repository.js';
import { followLedRoom } from '../../data/room/led-room-connections.js';
import { getResume } from '../../data/settings-repository.js';
import { GUEST_SETLIST_ID } from '../../domain/guest-setlist.js';
import { continueSongId } from '../../domain/resume.js';
import { REMOVE_GUEST_ACTION, REMOVE_GUEST_DIALOG_ID } from '../components/guest-setlist.js';
import { LED_ROOMS_ID, ledRoomBlocks } from '../components/led-rooms.js';
import { closeDialogs, openDialog } from '../dialogs.js';
import { delegate } from '../events.js';
import { render } from '../html.js';
import { renderKeepingFocus } from '../keep-focus.js';
import { BAND_HASH } from '../routes.js';
import { openStartRoom } from '../start-room.js';
import { tabActions } from '../tabs.js';
import { BAND_OFFLINE_ID, START_ROOM_ACTION, bandView, offlineLine } from '../views/band-view.js';

/** @returns {import('../router.js').Screen} */
export function createBandScreen() {
  let scroll = 0;

  return {
    async load() {
      const [guest, resume, ledRooms] = await Promise.all([getGuestSetlist(), getResume(GUEST_SETLIST_ID), listLedRooms()]);
      return { guest, continueId: guest && continueSongId(resume, guest.songs), ledRooms };
    },

    show(root, /** @type {{ guest: import('../../domain/guest-setlist.js').GuestSetlist | null, continueId: string | null, ledRooms: import('../../domain/led-room.js').LedRoom[] }} */ { ledRooms, ...data }, navigation) {
      // An ended room stays, saying so, until the screen is shown again.
      const rooms = ledRooms.map((room) => {
        const shown = { room, state: /** @type {import('../../data/room/led-room-connections.js').LedRoomState} */ (/** @type {unknown} */ (null)), stop: () => {} };
        return Object.assign(shown, followLedRoom(room, (state) => {
          shown.state = state;
          renderKeepingFocus(/** @type {HTMLElement} */ (root.querySelector(`#${LED_ROOMS_ID}`)), ledRoomBlocks(rooms));
        }));
      });
      render(root, bandView({ ...data, rooms, online: navigator.onLine, now: new Date() }));
      window.scrollTo(0, scroll);

      const follow = () => render(/** @type {HTMLElement} */ (root.querySelector(`#${BAND_OFFLINE_ID}`)), offlineLine(navigator.onLine));
      window.addEventListener('online', follow);
      window.addEventListener('offline', follow);
      const start = async (_event, button) => {
        if (navigator.onLine) await openStartRoom(button, navigation);
      };
      const removeGuest = async (_event, button) => {
        const question = /** @type {HTMLDialogElement} */ (root.querySelector(`#${REMOVE_GUEST_DIALOG_ID}`));
        if (await openDialog(question, button) !== 'remove') return;
        await removeGuestSetlist();
        if (button.isConnected) await navigation.replace(BAND_HASH);
      };
      const stop = delegate(root, 'click', { ...tabActions(navigation), [START_ROOM_ACTION]: start, [REMOVE_GUEST_ACTION]: removeGuest });
      return () => {
        scroll = window.scrollY;
        window.removeEventListener('online', follow);
        window.removeEventListener('offline', follow);
        rooms.forEach((room) => room.stop());
        closeDialogs(root);
        stop();
      };
    },
  };
}
