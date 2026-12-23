// The WebSocket messages of a room (live-room.md, *Join a room*, *Letting people in*,
// *Switching songs* and *Lock, end, leave*; ADR P-0016): reading what a client sends,
// the nickname's rules and the one form of an error. Pure rules, without the runtime's modules, so unit tests in Node use them.
//
// Every message is a JSON object with a `type`. The first message of a socket says who
// connects (room.js):
//   { "type": "join", "nickname": "Anna", "device": "…" }        a new member asks to join; `device`
//                                                                (a random UUID) may be left out
//   { "type": "rejoin", "memberId": "…", "secret": "…" }         a member comes back
//   { "type": "lead", "token": "…" }                             the leader, with the leader token
// then the leader answers requests and gives or takes the right to switch songs:
//   { "type": "approve", "requestId": "…", "canSwitch": true }   `canSwitch` may be left out (false)
//   { "type": "reject", "requestId": "…" }
//   { "type": "can-switch", "memberId": "…", "canSwitch": false }
//   { "type": "remove", "memberId": "…" }                         the member leaves the room
//   { "type": "lock", "locked": true }                            `false` opens the room again
//   { "type": "end" }                                             the room ends for everybody
// and the leader or a member with the right moves the room; anyone in may ask for the setlist:
//   { "type": "switch", "song": 3 }                               a position in the setlist from 0
//   { "type": "setlist" }                                         answered with one binary message
// and a member leaves on its own:
//   { "type": "leave" }
// What the room sends is described in room.js.
// The heartbeat `{"type":"ping"}` is answered `{"type":"pong"}` by the runtime itself,
// without waking the room (room.js). Tokens and secrets travel only here, never in the
// socket's address.

import { parseJson } from '../../app/src/domain/library-file.js';
import { PING, PONG, REFUSED, REPLACED } from '../../app/src/domain/room-protocol.js';
import { readNickname as nicknameForm, visibleNickname } from '../../app/src/domain/nickname.js';
import { ERRORS, LIMITS } from './limits.js';

// The heartbeat, the close code and the reason of a replaced socket, shared with the app.
export { PING, PONG, REFUSED, REPLACED };

/** The name members see for the leader; no member may take it (letter case ignored). */
export const LEADER_NAME = 'Leader';

/**
 * Whether a message of a client is longer than LIMITS.messageBytes in UTF-8 (a binary
 * message by its bytes). A text is never shorter in UTF-8 than in UTF-16 code units, so
 * a long one is not encoded to know it.
 * @param {string | ArrayBuffer} data the message as the runtime gives it
 * @returns {boolean}
 */
export function tooBig(data) {
  if (typeof data !== 'string') return data.byteLength > LIMITS.messageBytes;
  if (data.length > LIMITS.messageBytes) return true;
  return new TextEncoder().encode(data).length > LIMITS.messageBytes;
}

/**
 * A message of a client as an object with a text `type`, or null when it is no such
 * JSON (a binary message included).
 * @param {unknown} data the message as the runtime gives it
 * @returns {{ type: string, [field: string]: unknown } | null}
 */
export function readMessage(data) {
  if (typeof data !== 'string') return null;
  const message = parseJson(data);
  if (typeof message !== 'object' || message === null || Array.isArray(message)) return null;
  return typeof message.type === 'string' ? message : null;
}

/**
 * A nickname as kept, in the app's one form (domain/nickname.js): one line, trimmed, 1–LIMITS.nicknameLength
 * characters (UTF-16 code units, as a text field of a browser counts them).
 * @param {unknown} text
 * @returns {{ ok: true, nickname: string } | { ok: false, code: 'bad-request' | 'nickname-taken' }}
 *   `nickname-taken` for the word "Leader", which the members see for the leader
 */
export function readNickname(text) {
  if (typeof text !== 'string' || !text.isWellFormed()) return { ok: false, code: 'bad-request' };
  const nickname = nicknameForm(text);
  if (nickname === '') return { ok: false, code: 'bad-request' };
  if (nicknameKey(nickname) === nicknameKey(LEADER_NAME)) return { ok: false, code: 'nickname-taken' };
  return { ok: true, nickname };
}

/**
 * The form of a nickname by which two are the same: only what people see of it
 * (domain/nickname.js), letter case ignored, and a letter with an accent the same whether
 * written as one character or as two (NFC).
 * @param {string} nickname a nickname as kept
 * @returns {string}
 */
export const nicknameKey = (nickname) => visibleNickname(nickname).normalize('NFC').toLowerCase();

/**
 * The text of an error message: `{ "type": "error", "code": … }`, the codes of the API's
 * errors (limits.js, `ERRORS`), which the app maps to its lines.
 * @param {keyof typeof ERRORS} code a code of `ERRORS`; any other is a bug and throws
 * @returns {string}
 */
export function errorMessage(code) {
  if (!Object.hasOwn(ERRORS, code)) throw new Error(`Unknown error code: ${code}`);
  return JSON.stringify({ type: 'error', code });
}
