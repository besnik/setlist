// The room this device is in as a member (live-room.md, *Join a room*): the only way the
// app reads and writes it. One small record in localStorage, outside the library, so
// backup, export and sync never see it and the member's secret never leaves in a file.
// Read afresh each time (another tab may have joined or left). When storage is refused it
// is kept in memory while the app is open (sharedText of settings-repository.js).

import { sharedText } from './settings-repository.js';
import { parseJson } from '../domain/library-file.js';
import { validateMemberRoom } from '../domain/member-room.js';

/** @typedef {import('../domain/member-room.js').MemberRoom} MemberRoom */

const stored = sharedText('setlist.memberRoom');

/**
 * @returns {MemberRoom | null} null when there is none, or it is damaged or past its time:
 *   it is forgotten then, with its secret
 */
export function getMemberRoom() {
  const text = stored.read();
  if (text === null) return null;
  const room = validateMemberRoom(parseJson(text), Date.now());
  if (room === null) forgetMemberRoom();
  return room;
}

/** @param {MemberRoom} room */
export function saveMemberRoom(room) {
  stored.write(JSON.stringify(room));
}

/** Forgets the room with the member's secret (nothing happens when there is none). */
export function forgetMemberRoom() {
  stored.remove('null');
}
