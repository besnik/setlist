// The WebSocket of a room (live-room.md, *Join a room* and *Letting people in*; ADR
// P-0016): `GET /api/room/socket?v=<protocol>&pin=<PIN>` with the WebSocket's upgrade.
// The leader, a member coming back and whoever asks to join all connect here; who they
// are is said by the socket's first message (messages.js), never by the address, so no
// token or secret is ever in an address or a log. The PIN is in the address: it is the
// room's address, not a secret.
//
// The Worker refuses pages of other origins (T-248), checks the protocol and the PIN's
// form, asks the Lobby for the live room with the PIN (the Lobby counts a PIN of no live room as a try of the caller's address
// and refuses `too-many-tries` past its limit, T-210) and hands the request to the
// room's own object (room.js), which accepts
// the socket. A browser cannot read the answer of a refused upgrade, so a refusal is a
// socket too: it gets one message `{ "type": "error", "code": … }` and is closed with
// code REFUSED and the error code as its reason. No module here imports the runtime's
// `cloudflare:` modules (WebSocketPair is a global of the runtime), so the router and
// its unit tests in Node load it.

import { addressOf } from './address.js';
import { error } from './answers.js';
import { LOBBY_NAME } from './create-room.js';
import { REFUSED, errorMessage } from './messages.js';
import { PIN_PATTERN } from './pin.js';

/**
 * A socket that only says why it is refused, then closes: the answer of a WebSocket
 * the server does not let in (the Worker's and the room's).
 * @param {string} code a code of `ERRORS` (limits.js)
 * @returns {Response} 101 with the client's end of the socket
 */
export function refuseSocket(code) {
  const [client, server] = Object.values(new WebSocketPair());
  server.accept();
  server.send(errorMessage(code));
  server.close(REFUSED, code);
  return new Response(null, { status: 101, webSocket: client });
}

/**
 * Whether a page of another origin asks: a browser lets any page open a WebSocket to any
 * server and only says whose page it is, in the header `Origin`, which no page can change.
 * A call without it comes from no browser; it could write any origin, so it goes on.
 * @param {Request} request
 * @returns {boolean}
 */
function fromAnotherPage(request) {
  const origin = request.headers.get('origin');
  return origin !== null && origin !== new URL(request.url).origin;
}

/**
 * Answers `GET /api/room/socket`.
 * @param {Request} request
 * @param {{ LOBBY: DurableObjectNamespace, ROOM: DurableObjectNamespace }} env
 * @param {'ok' | 'update' | 'unsupported'} protocol the version `v` of the address (router.js)
 * @returns {Promise<Response>}
 */
export async function joinRoom(request, env, protocol) {
  if (request.method !== 'GET') return error('method', { headers: { allow: 'GET' } });
  if (request.headers.get('upgrade')?.toLowerCase() !== 'websocket') return error('bad-request');
  if (fromAnotherPage(request)) return error('not-allowed');
  if (protocol === 'update') return refuseSocket('update');
  if (protocol === 'unsupported') return refuseSocket('unavailable');
  const pin = new URL(request.url).searchParams.get('pin') ?? '';
  if (!PIN_PATTERN.test(pin)) return refuseSocket('room-not-found');
  const found = await env.LOBBY.getByName(LOBBY_NAME).findRoom(pin, addressOf(request));
  if (found.refused) return refuseSocket(found.refused);
  return env.ROOM.get(env.ROOM.idFromString(found.roomId)).fetch(request);
}
