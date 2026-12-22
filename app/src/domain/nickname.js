// The nickname of the device's user in live rooms (live-room.md, *Live room in Settings*
// and *Join a room*): its longest length and its one form. The server checks a nickname
// again when somebody asks to join (worker/src/messages.js) and takes the length from here. Pure.

import { cleanLine } from './song-fields.js';

/** The longest nickname, in UTF-16 code units, as a text field counts them. */
export const MAX_NICKNAME_LENGTH = 24;

/**
 * The nickname as kept: one line, trimmed; '' (no nickname) when it is too long or no text.
 * @param {unknown} text
 * @returns {string}
 */
export function readNickname(text) {
  const nickname = typeof text === 'string' ? cleanLine(text) : '';
  return nickname.length <= MAX_NICKNAME_LENGTH ? nickname : '';
}
