// The protocol of the live room (live-room.md; the server reference
// docs/product/live-room-server.md, "WebSocket messages"): what the app and the server
// must agree on. The one place of these values: the server (worker/src) imports them
// from here, as it may import the domain layer. Also the app's check of every message a
// room sends. Pure rules, no browser APIs.

import { parseJson } from './library-file.js';

/** The protocol of the API and the WebSocket messages; raised when they change. */
export const PROTOCOL = 1;

/** The header with the protocol version of a call. */
export const PROTOCOL_HEADER = 'x-protocol';

/** The header that carries the band access key (only to create a room); never the address. */
export const BAND_KEY_HEADER = 'x-band-key';

/** The heartbeat of the app and the server's answer, both exact texts. */
export const PING = '{"type":"ping"}';
export const PONG = '{"type":"pong"}';

/** The close code of a socket the server refuses or sends away; the reason is the error code. */
export const REFUSED = 4000;

/** The reason of a normal close (1000): newer connections of the same person took this one's place. */
export const REPLACED = 'replaced';

/**
 * A message of a room, checked. `type` says which fields it has (the server reference,
 * "From the room to the app").
 * @typedef {{ type: string, [field: string]: any }} RoomMessage
 */

const text = (value) => typeof value === 'string';
const flag = (value) => typeof value === 'boolean';
const position = (value) => Number.isSafeInteger(value) && value >= 0;
const date = (value) => text(value) && !Number.isNaN(Date.parse(value));
const optional = (check) => (value) => value === undefined || check(value);
const listOf = (fields) => (value) => Array.isArray(value) && value.every((item) => hasFields(item, fields));

/** Whether a value is an object whose fields all pass their checks. */
const hasFields = (value, fields) => typeof value === 'object' && value !== null
  && Object.entries(fields).every(([name, check]) => check(value[name]));

/** The fields of each message by its type; `optional` ones only some receivers get. */
const MESSAGES = new Map(Object.entries({
  waiting: { name: text },
  room: { pin: text, name: text, endsAt: date, song: position, locked: flag },
  welcome: { memberId: text, secret: optional(text), nickname: text, name: text, canSwitch: flag, song: position },
  people: {
    leaderOnline: flag,
    members: listOf({ nickname: text, online: flag, id: optional(text), canSwitch: optional(flag) }),
    waiting: optional(listOf({ id: text, nickname: text })),
  },
  song: { song: position },
  right: { canSwitch: flag },
  locked: { locked: flag },
  pong: {},
  error: { code: text },
}));

/**
 * Reads a text message of a room. The names in it come from other people: they are
 * plain text, which the views escape as any other.
 * @param {string} data
 * @returns {RoomMessage | null} null when it is no message the app knows or a field of
 *   it is missing or wrong
 */
export function readRoomMessage(data) {
  const message = /** @type {any} */ (parseJson(data));
  const fields = MESSAGES.get(message?.type);
  return fields !== undefined && hasFields(message, fields) ? message : null;
}
