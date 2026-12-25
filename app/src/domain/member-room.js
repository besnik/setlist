// The room this device is in as a member (live-room.md, *Join a room*): what the device
// keeps of it until it ends, so it comes back without a new approval. Pure rules, no
// storage (the repository is data/member-room-repository.js): its type, the check of its
// record, the PIN as typed and what is wrong in the join form.

import { PIN_PATTERN } from './led-room.js';
import { isRoomName } from './room-name.js';
import { isDateTime } from './song-fields.js';

/** The longest life of a room, from its creation (the server: LIMITS.roomLifetimeHours). */
const ROOM_LIFE_MS = 24 * 60 * 60 * 1000;

/** The number of digits of a PIN. */
export const PIN_LENGTH = 4;

/**
 * @typedef {object} MemberRoom
 * @property {string} pin
 * @property {string} name the room name
 * @property {string} memberId
 * @property {string} secret proves the member: never shown, logged or put into an address
 * @property {string} joinedAt when the leader let the device in, an ISO date-time
 */

/**
 * Checks a record and returns it as a `MemberRoom` (a copy with only its fields), or null
 * when there is none, it is damaged, or its room has surely ended by now.
 * @param {unknown} record
 * @param {number} now milliseconds
 * @returns {MemberRoom | null}
 */
export function validateMemberRoom(record, now) {
  if (typeof record !== 'object' || record === null) return null;
  const { pin, name, memberId, secret, joinedAt } = /** @type {Record<string, unknown>} */ (record);
  if (typeof pin !== 'string' || !PIN_PATTERN.test(pin) || !isRoomName(name) || !isDateTime(joinedAt)) return null;
  if (typeof memberId !== 'string' || memberId === '' || typeof secret !== 'string' || secret === '') return null;
  return Date.parse(joinedAt) + ROOM_LIFE_MS > now ? { pin, name, memberId, secret, joinedAt } : null;
}

/**
 * The digits of a PIN as typed or pasted ("48 21"), at most as many as a PIN has.
 * @param {string} text
 */
export const pinDigits = (text) => text.replace(/\D/g, '').slice(0, PIN_LENGTH);

/** @typedef {import('./song-fields.js').InputError} InputError */

/** Why the digits cannot be sent, or null when they can. @param {string} pin @returns {InputError | null} */
export const pinError = (pin) => (pin.length === PIN_LENGTH ? null : { code: 'pin-incomplete' });

/** Why a cleaned nickname cannot be sent, or null when it can. @param {string} nickname @returns {InputError | null} */
export const nicknameError = (nickname) => (nickname === '' ? { code: 'nickname-missing' } : null);
