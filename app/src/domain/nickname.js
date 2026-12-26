// The nickname of the device's user in live rooms (live-room.md, *Live room in Settings*
// and *Join a room*): its longest length, its one form and what of it can be seen. The server checks a nickname
// again when somebody asks to join (worker/src/messages.js) and takes the length and the reserved words from here. Pure.

import { cleanLine } from './song-fields.js';

/** The longest nickname, in UTF-16 code units, as a text field counts them. */
export const MAX_NICKNAME_LENGTH = 24;

/**
 * The word for the leader in every offered language (the key 'liveRoom.leader' of its
 * dictionary): each member sees the leader by the one of their own language, so no member
 * may take any of them (languages.md, *Reserved nicknames*). Slovak and Czech have the same
 * word. In lower case: they are only compared, letter case ignored.
 */
export const RESERVED_NICKNAMES = Object.freeze(['leader', 'kapelník', 'bandleader']);

// Characters that show nothing: the ones Unicode tells a font to leave out (joiners, the
// soft hyphen, variation selectors), control and format characters. The Hangul fillers and
// the blank Braille cell are drawn as a space, though `\s` does not hold them.
const SHOWS_NOTHING = /[\p{Default_Ignorable_Code_Point}\p{Cc}\p{Cf}]/gu;
const SPACES = /[\s\u2800\u3164\uFFA0]+/g;

/**
 * What people see of a nickname, only to compare it: without the characters that show
 * nothing, every run of spaces one space. The nickname itself keeps them, as an emoji can
 * be several characters held together by an invisible one.
 * @param {string} nickname
 * @returns {string}
 */
export const visibleNickname = (nickname) => nickname.replace(SPACES, ' ').replace(SHOWS_NOTHING, '').replace(SPACES, ' ').trim();

/**
 * The nickname as kept: one line, trimmed; '' (no nickname) when it is too long, shows nothing or is no text.
 * @param {unknown} text
 * @returns {string}
 */
export function readNickname(text) {
  const nickname = typeof text === 'string' ? cleanLine(text) : '';
  return nickname.length <= MAX_NICKNAME_LENGTH && visibleNickname(nickname) !== '' ? nickname : '';
}
