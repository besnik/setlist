// The router of the server's `/api/` (live-room.md, ADR P-0016): which code answers
// which address, the protocol version and the JSON answers. worker/src/index.js, the
// Worker's entry, hands it every call that is no static file of the app, and the app's
// `sw.js`, which counts an opening of the app (app-opening.js, T-292).
//
// Addresses: the app's API `/api/room/…` (`health`, `create`, `socket`); the admin area
// `/api/admin/<domain>/…` (admin.js, T-212), which needs no protocol: the app never
// calls it. Every call of the app's API carries the
// protocol version in the header `x-protocol`; a too old app gets the code `update`.
// The WebSocket `socket` carries it as `v` in its address instead, as a browser cannot
// set a header on a WebSocket (join-room.js). The health check answers without it, so a
// script or a person can try the server.

import { PROTOCOL, PROTOCOL_HEADER } from '../../app/src/domain/room-protocol.js';
import { ADMIN_PREFIX, admin } from './admin.js';
import { SERVICE_WORKER_PATH, serveServiceWorker } from './app-opening.js';
import { createRoom } from './create-room.js';
import { joinRoom } from './join-room.js';
import { error, json } from './answers.js';

export { error, json };

// The protocol the server speaks is the one of the app of the same release.
export { PROTOCOL, PROTOCOL_HEADER };

/** The oldest protocol the server still serves; an older app is asked to update. */
export const MIN_PROTOCOL = 1;

/**
 * Reads a protocol version an app sent.
 * @param {string | null} text the version: the header `x-protocol`, or `v` of a WebSocket's address
 * @returns {'ok' | 'update' | 'unsupported'} `update` when it is missing, not a whole
 *   number or older than MIN_PROTOCOL; `unsupported` when it is newer than this server
 */
export function protocolOfVersion(text) {
  if (typeof text !== 'string' || !/^\d{1,6}$/.test(text)) return 'update';
  const version = Number(text);
  if (version < MIN_PROTOCOL) return 'update';
  if (version > PROTOCOL) return 'unsupported';
  return 'ok';
}

/**
 * Reads the protocol version an app sent in its header.
 * @param {Request} request
 * @returns {'ok' | 'update' | 'unsupported'} as `protocolOfVersion`
 */
export function protocolOf(request) {
  return protocolOfVersion(request.headers.get(PROTOCOL_HEADER));
}

/**
 * `/api/room/health`: the server runs, and which protocol it speaks.
 * @param {Request} request
 * @returns {Response}
 */
function health(request) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return error('method', { headers: { allow: 'GET, HEAD' } });
  return json(200, { status: 'ok', protocol: PROTOCOL, minProtocol: MIN_PROTOCOL });
}

/** The routes of the app's API that need the protocol, by the path after `/api/room/`. */
const ROOM_ROUTES = new Map([
  ['create', createRoom], // POST: create a room (create-room.js)
]);

/**
 * The app's API `/api/room/…`: the health check answers anyone; every other call
 * needs a protocol this server serves.
 * @param {Request} request
 * @param {string} path the path after `/api/room/`
 * @param {object} env the Worker's bindings
 * @returns {Response | Promise<Response>}
 */
function room(request, path, env) {
  if (path === 'health') return health(request);
  // GET with the WebSocket's upgrade: join or come back to a room (join-room.js).
  if (path === 'socket') return joinRoom(request, env, protocolOfVersion(new URL(request.url).searchParams.get('v')));
  const protocol = protocolOf(request);
  if (protocol === 'update') return error('update');
  if (protocol === 'unsupported') return error('unavailable', { status: 400 });
  const route = ROOM_ROUTES.get(path);
  return route ? route(request, env) : error('not-found');
}

/**
 * Answers one call of the server.
 * @param {Request} request
 * @param {object} env the Worker's bindings (`LOBBY` and `ROOM`, the namespaces of the Durable Objects;
 *   `ADMIN_LIMIT` and the secret `ADMIN_TOKEN` of the admin area; `ASSETS`, the app's files, and
 *   `OPENINGS`, the dataset of the app's openings)
 * @returns {Response | Promise<Response>}
 */
export function route(request, env) {
  const { pathname } = new URL(request.url);
  if (pathname === SERVICE_WORKER_PATH) return serveServiceWorker(request, env);
  if (pathname.startsWith('/api/room/')) return room(request, pathname.slice('/api/room/'.length), env);
  if (pathname.startsWith(ADMIN_PREFIX)) return admin(request, pathname.slice(ADMIN_PREFIX.length), env);
  if (pathname === '/api' || pathname.startsWith('/api/')) return error('not-found');
  return new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
}

/**
 * The Worker's handler (index.js): every call that is no static file of the app, and `sw.js`. An
 * unexpected error is logged and answered `unavailable`.
 * @param {Request} request
 * @param {object} env the Worker's bindings
 * @returns {Promise<Response>}
 */
export async function handle(request, env) {
  try {
    return await route(request, env);
  } catch (failure) {
    // Only the error: never the request, whose headers may carry a key or a token.
    console.error('Unexpected error of the server:', failure);
    return error('unavailable');
  }
}
