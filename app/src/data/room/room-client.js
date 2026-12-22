// The calls of the live room's API over HTTPS (live-room.md, *Start a room*; the server
// reference, "The app's API"): today only *Create room*. The room itself, its messages
// and coming back after a lost connection, is a WebSocket: room-connection.js.
//
// The band access key goes only into its header, never into an address, an error or a
// log. The browser's parts can be passed in, so tests run without a browser.

import { BAND_KEY_HEADER, PROTOCOL, PROTOCOL_HEADER } from '../../domain/room-protocol.js';
import { knownCode, roomError } from './room-error.js';
import { packUpload } from './room-packing.js';

/** The longest wait for the answer: a slow network of a club still sends 128 KB in it. */
const ANSWER_MS = 30_000;

const BROWSER_PARTS = {
  /** @type {typeof fetch} */
  fetch: (...args) => globalThis.fetch(...args),
  online: () => globalThis.navigator?.onLine !== false,
  now: () => Date.now(),
};

/**
 * A new room: `leaderToken` is given only here, so the caller keeps it with the PIN.
 * @typedef {{ pin: string, name: string, endsAt: string, leaderToken: string }} CreatedRoom
 */

/**
 * Creates a live room with a setlist.
 * @param {{ bandKey: string, name: string, roomSetlist: import('./room-packing.js').RoomSetlist }} room
 *   `bandKey` as the user typed it, `name` the room name
 * @param {Partial<typeof BROWSER_PARTS>} [parts]
 * @returns {Promise<CreatedRoom>} rejects with a RoomError (room-error.js) when there is no room
 */
export async function createRoom({ bandKey, name, roomSetlist }, parts = {}) {
  const browser = { ...BROWSER_PARTS, ...parts };
  // Any other character is in no key, and fetch would refuse it in a header.
  if (!/^[\x20-\x7e]+$/.test(bandKey)) throw roomError('key-invalid', 'Create room: the band access key has characters no key has');
  const body = await packUpload(name, roomSetlist, new Date(browser.now()).toISOString());
  const { status, answer } = await post(browser, body, bandKey);
  if (status !== 201) throw roomError(knownCode(answer?.error?.code), `Create room: answered ${status}`);
  if (!isCreatedRoom(answer)) throw roomError('unavailable', 'Create room: the answer has no usable room');
  return { pin: answer.pin, name: answer.name, endsAt: answer.endsAt, leaderToken: answer.leaderToken };
}

/**
 * Sends the upload and reads the answer. An answer that is not JSON (e.g. of the dev
 * server, which has no live rooms) is no usable answer.
 * @param {typeof BROWSER_PARTS} browser
 * @param {ArrayBuffer} body
 * @param {string} bandKey
 * @returns {Promise<{ status: number, answer: any }>}
 */
async function post(browser, body, bandKey) {
  try {
    const response = await browser.fetch('/api/room/create', {
      method: 'POST',
      cache: 'no-store',
      headers: { 'content-type': 'application/gzip', [PROTOCOL_HEADER]: String(PROTOCOL), [BAND_KEY_HEADER]: bandKey },
      body,
      signal: AbortSignal.timeout(ANSWER_MS),
    });
    return { status: response.status, answer: await response.json() };
  } catch (error) {
    // TypeError: no connection, or it broke; TimeoutError: no answer in ANSWER_MS;
    // SyntaxError: the answer is not JSON.
    if (!(error instanceof TypeError) && !(error instanceof SyntaxError) && error?.name !== 'TimeoutError') throw error;
    throw roomError(browser.online() ? 'unavailable' : 'offline', 'Create room: no usable answer', { cause: error });
  }
}

/** Whether an answer holds all of a created room (validated at the boundary). */
const isCreatedRoom = (answer) => ['pin', 'name', 'endsAt', 'leaderToken'].every((field) => typeof answer?.[field] === 'string' && answer[field] !== '')
  && !Number.isNaN(Date.parse(answer.endsAt));
