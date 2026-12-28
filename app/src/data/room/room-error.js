// The errors of the live room (live-room.md, *Messages*): why a call or a connection
// failed, as a code the UI words. The codes are the server's (worker/src/limits.js,
// `ERRORS`; a unit test compares them) and `offline`, which only the app can know.

/** @type {readonly string[]} */
export const ROOM_ERROR_CODES = Object.freeze([
  'offline',
  'room-not-found', 'room-locked', 'room-full', 'rejected', 'removed', 'nickname-taken',
  'key-invalid', 'key-expired', 'key-rooms-limit', 'key-daily-limit', 'too-big', 'too-many-tries', 'busy',
  'update', 'unavailable',
  'bad-request', 'not-allowed', 'not-found', 'method',
]);

/**
 * A code the server gave, or `unavailable` for anything the app does not know.
 * @param {unknown} code
 * @returns {string} one of ROOM_ERROR_CODES
 */
export const knownCode = (code) => (typeof code === 'string' && ROOM_ERROR_CODES.includes(code) ? code : 'unavailable');

/**
 * Makes the error a call fails with: `name` is 'RoomError', `code` says why.
 * @param {string} code one of ROOM_ERROR_CODES; any other is a bug and throws
 * @param {string} message details for the app's log, never shown to the user and never
 *   with a key, a token or a secret
 * @param {{ cause?: unknown }} [options]
 * @returns {Error & { code: string }}
 */
export function roomError(code, message, options) {
  if (!ROOM_ERROR_CODES.includes(code)) throw new TypeError(`roomError: unknown code '${code}'`);
  return Object.assign(new Error(message, options), { name: 'RoomError', code });
}
