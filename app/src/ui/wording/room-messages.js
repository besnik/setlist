// What the app says when a live room refuses or fails (live-room.md, *Messages*): one line
// for a code of data/room/room-error.js or the reason a room was left; the state of the
// connection to a room; and the text of Share link. A band access key that cannot be used
// has its own question (ui/band-key-flow.js), whose line is `bandKeyLine`.

import { t } from '../texts.js';

/** @type {Readonly<Record<string, () => string>>} */
const LINES = Object.freeze({
  offline: () => t('room.offline'),
  'room-not-found': () => t('room.notFound'),
  'room-locked': () => t('room.locked'),
  'room-full': () => t('room.full'),
  rejected: () => t('room.rejected'),
  removed: () => t('room.removed'),
  'nickname-taken': () => t('room.nicknameTaken'),
  'room-ended': () => t('room.ended'),
  left: () => t('room.left'),
  'key-rooms-limit': () => t('room.keyRoomsLimit'),
  'key-daily-limit': () => t('room.keyDailyLimit'),
  'too-big': () => t('room.tooBig'),
  'too-many-tries': () => t('room.tooManyTries'),
  busy: () => t('room.busy'),
  update: () => t('room.update'),
});

/**
 * @param {string} code
 * @returns {string}
 */
export const roomLine = (code) => (Object.hasOwn(LINES, code) ? LINES[code]() : t('room.unavailable'));

/**
 * Why the server refused the band access key, for the question that asks for another.
 * @param {string} code
 * @returns {string | null} null: the code is not about the key
 */
export function bandKeyLine(code) {
  if (code === 'key-invalid') return t('bandKey.invalid');
  return code === 'key-expired' ? t('bandKey.expired') : null;
}

/**
 * The state of the connection to a room, while there is none.
 * @param {string} connection 'connecting', 'offline', or any other state
 * @returns {string | null} null: not about the connection, the screen says its own state
 */
export function connectionLine(connection) {
  if (connection === 'connecting') return t('room.connecting');
  return connection === 'offline' ? t('room.reconnecting') : null;
}

/**
 * The text a leader sends to the band: the PIN first, for who has the app
 * (an iPhone opens a link in Safari, not in the app on the Home Screen), then the link to
 * join for who does not.
 * @param {{ name: string, pin: string }} room
 * @param {string} link
 * @returns {string}
 */
export const inviteText = ({ name, pin }, link) => t('room.invite', { name, pin, link });
