// The room this device is in as a member, together with the setlist it brought
// (live-room.md, *Join a room*): what the Band screen and the Join screen both show and
// follow. A setlist that arrives is read from the device before the screen hears of it, so
// Play never leads to the setlist of an older room.

import { getGuestSetlist } from '../data/guest-setlist-repository.js';
import { followMemberRoom } from '../data/room/member-room-connection.js';
import { getResume } from '../data/settings-repository.js';
import { GUEST_SETLIST_ID } from '../domain/guest-setlist.js';
import { continueSongId } from '../domain/resume.js';

/**
 * @typedef {object} KeptGuest
 * @property {import('../domain/guest-setlist.js').GuestSetlist | null} guest the guest setlist on the device
 * @property {string | null} continueId its song to continue with
 */

/** @typedef {KeptGuest & { member: import('../data/room/member-room-connection.js').MemberRoomState | null }} GuestRoom */

/** @returns {Promise<KeptGuest>} */
export async function loadGuest() {
  const [guest, resume] = await Promise.all([getGuestSetlist(), getResume(GUEST_SETLIST_ID)]);
  return { guest, continueId: guest && continueSongId(resume, guest.songs) };
}

/**
 * @param {KeptGuest} loaded what loadGuest gave when the screen was loaded
 * @param {(now: GuestRoom) => void} onChange
 * @returns {{ now: GuestRoom, stop: () => void }}
 */
export function followGuestRoom({ guest, continueId }, onChange) {
  let stopped = false;
  let kept = { guest, continueId };
  /** @type {Promise<void> | null} the arrived setlist being read: changes wait for it */
  let reading = null;
  const read = () => {
    reading = loadGuest().then((now) => { kept = now; }).finally(() => { reading = null; });
  };
  const change = async () => {
    await reading;
    if (!stopped) onChange({ ...kept, member: last });
  };
  const followed = followMemberRoom((member) => {
    const arrived = member?.setlist === 'kept' && last?.setlist !== 'kept';
    last = member;
    if (arrived) read();
    return change();
  });
  let last = followed.state;
  if (last?.setlist === 'kept') { // it may have arrived after the screen was loaded
    read();
    change();
  }
  return {
    now: { ...kept, member: last },
    stop() {
      stopped = true;
      followed.stop();
    },
  };
}
