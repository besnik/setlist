// The Band screen (product spec live-room.md, Band tab, M300): shows the Live room card;
// while the screen is shown, its offline line follows the connection (navigator.onLine
// and the online / offline events). The screen keeps its scroll position while the app
// is open, as the other tabs' screens do; the tab bar switches screens (ui/tabs.js).
// Start a room asks for the band access key first when the device keeps none (T-220);
// while offline it opens nothing. What follows the key comes with T-222.
// The guest setlist (T-221): Play is a link to play mode, whose close comes back here;
// Remove asks first and then shows the screen again without it. A failed remove changes
// nothing and reaches the app's one error message (ui/error-notice.js).

import { getGuestSetlist, removeGuestSetlist } from '../../data/guest-setlist-repository.js';
import { getBandKey, getResume } from '../../data/settings-repository.js';
import { GUEST_SETLIST_ID } from '../../domain/guest-setlist.js';
import { continueSongId } from '../../domain/resume.js';
import { askBandKey } from '../band-key-flow.js';
import { REMOVE_GUEST_ACTION, REMOVE_GUEST_DIALOG_ID } from '../components/guest-setlist.js';
import { closeDialogs, openDialog } from '../dialogs.js';
import { delegate } from '../events.js';
import { render } from '../html.js';
import { BAND_HASH } from '../routes.js';
import { tabActions } from '../tabs.js';
import { BAND_OFFLINE_ID, START_ROOM_ACTION, bandView, offlineLine } from '../views/band-view.js';

/** @returns {import('../router.js').Screen} */
export function createBandScreen() {
  let scroll = 0;

  return {
    async load() {
      const [guest, resume] = await Promise.all([getGuestSetlist(), getResume(GUEST_SETLIST_ID)]);
      return { guest, continueId: guest && continueSongId(resume, guest.songs) };
    },

    show(root, /** @type {{ guest: import('../../domain/guest-setlist.js').GuestSetlist | null, continueId: string | null }} */ data, navigation) {
      render(root, bandView({ ...data, online: navigator.onLine, now: new Date() }));
      window.scrollTo(0, scroll);

      const follow = () => render(/** @type {HTMLElement} */ (root.querySelector(`#${BAND_OFFLINE_ID}`)), offlineLine(navigator.onLine));
      window.addEventListener('online', follow);
      window.addEventListener('offline', follow);
      const start = async (_event, button) => {
        if (!navigator.onLine || await getBandKey() || !button.isConnected) return;
        await askBandKey(button);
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
        closeDialogs(root);
        stop();
      };
    },
  };
}
