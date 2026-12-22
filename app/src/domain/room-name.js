// The name of a live room (live-room.md, *Start a room*): its longest length, its one form
// and the message of the form. The server takes the length from here (worker/src/limits.js)
// and checks the name again. Pure.

import { cleanLine } from './song-fields.js';

/** The longest room name, in UTF-16 code units, as a text field counts them. */
export const MAX_ROOM_NAME_LENGTH = 40;

/**
 * The room name as sent: one line, trimmed.
 * @param {string} text as typed
 * @returns {string}
 */
export const cleanRoomName = (text) => cleanLine(text);

/**
 * Why a cleaned room name cannot be used, or null when it can.
 * @param {string} name
 * @returns {string | null}
 */
export function roomNameError(name) {
  if (name === '') return 'Enter a name.';
  if (name.length > MAX_ROOM_NAME_LENGTH) return `Too long: ${name.length} characters, at most ${MAX_ROOM_NAME_LENGTH}.`;
  return null;
}

/**
 * Whether a value from outside (a stored record) is a room name as sent.
 * @param {unknown} value
 * @returns {value is string}
 */
export const isRoomName = (value) => typeof value === 'string' && cleanRoomName(value) === value && roomNameError(value) === null;

/**
 * The room name filled in for a setlist: its name, cut to the longest room name between
 * whole characters (half of an emoji would be refused by the server).
 * @param {string} setlistName
 * @returns {string}
 */
export function roomNameOf(setlistName) {
  let name = '';
  for (const character of cleanRoomName(setlistName)) {
    if (name.length + character.length > MAX_ROOM_NAME_LENGTH) break;
    name += character;
  }
  return name.trim();
}
