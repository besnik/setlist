// The way to the Start a room screen (live-room.md, *Band access key*), from the Live room
// card and from a setlist's More menu: a device without a key is asked for it first. The
// screen it is called from has the question in its view (components/band-key-dialog.js).
// Without a network nothing is asked: the Start a room screen says so.

import { getBandKey } from '../data/settings-repository.js';
import { askBandKey } from './band-key-flow.js';
import { startRoomHash } from './routes.js';

/**
 * @param {HTMLElement} button the tapped button
 * @param {import('./router.js').Navigation} navigation the shown screen's
 * @param {string} [setlistId] the setlist to choose
 */
export async function openStartRoom(button, navigation, setlistId) {
  const ready = !navigator.onLine || await getBandKey() !== '' || (button.isConnected && await askBandKey(button) !== '');
  if (ready && button.isConnected) navigation.open(startRoomHash(setlistId));
}
