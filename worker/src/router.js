// The router of the server's `/api/` (live-room.md, ADR P-0016): which code answers
// which address, the protocol version and the JSON answers. worker/src/index.js, the
// Worker's entry, hands it every call that is no static file of the app.
//
// Addresses: the app's API `/api/room/…` (here `/api/room/health`); the admin area
// `/api/admin/<domain>/…` comes with T-212. Every call of the app's API carries the
// protocol version in the header `x-protocol`; a too old app gets the code `update`.
// The health check answers without it, so a script or a person can try the server.

import { ERRORS } from './limits.js';

/** The protocol of the app's API and its WebSocket messages; raised when they change. */
export const PROTOCOL = 1;

/** The oldest protocol the server still serves; an older app is asked to update. */
export const MIN_PROTOCOL = 1;

/** The header with the app's protocol version. */
export const PROTOCOL_HEADER = 'x-protocol';

const JSON_HEADERS = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
  'x-content-type-options': 'nosniff',
};

/**
 * A JSON answer of the API: never cached.
 * @param {number} status HTTP status
 * @param {object} body the answer
 * @param {Record<string, string>} [headers] more headers
 * @returns {Response}
 */
export function json(status, body, headers = {}) {
  return new Response(JSON.stringify(body), { status, headers: { ...JSON_HEADERS, ...headers } });
}

/**
 * An error answer of the API: `{ "error": { "code": … } }`, the one format of errors.
 * The codes and their statuses are the table `ERRORS` of limits.js (the app's lines are
 * in live-room.md, *Messages*).
 * @param {keyof typeof ERRORS} code a code of `ERRORS`; any other is a bug and throws
 * @param {{ status?: number, headers?: Record<string, string> }} [options] a status other
 *   than the code's own, more headers
 * @returns {Response}
 */
export function error(code, { status, headers } = {}) {
  if (!Object.hasOwn(ERRORS, code)) throw new Error(`Unknown error code: ${code}`);
  return json(status ?? ERRORS[code], { error: { code } }, headers);
}

/**
 * Reads the protocol version an app sent.
 * @param {Request} request
 * @returns {'ok' | 'update' | 'unsupported'} `update` when it is missing, not a whole
 *   number or older than MIN_PROTOCOL; `unsupported` when it is newer than this server
 */
export function protocolOf(request) {
  const text = request.headers.get(PROTOCOL_HEADER) ?? '';
  if (!/^\d{1,6}$/.test(text)) return 'update';
  const version = Number(text);
  if (version < MIN_PROTOCOL) return 'update';
  if (version > PROTOCOL) return 'unsupported';
  return 'ok';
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

/** The routes of the app's API that need the protocol, by the path after `/api/room/` (the next tasks add them). */
const ROOM_ROUTES = new Map();

/**
 * The app's API `/api/room/…`: the health check answers anyone; every other call
 * needs a protocol this server serves.
 * @param {Request} request
 * @param {string} path the path after `/api/room/`
 * @returns {Response | Promise<Response>}
 */
function room(request, path) {
  if (path === 'health') return health(request);
  const protocol = protocolOf(request);
  if (protocol === 'update') return error('update');
  if (protocol === 'unsupported') return error('unavailable', { status: 400 });
  const route = ROOM_ROUTES.get(path);
  return route ? route(request) : error('not-found');
}

/**
 * Answers one call of the server.
 * @param {Request} request
 * @param {object} _env the Worker's bindings (`LOBBY`, the Lobby's namespace; T-205 uses it)
 * @returns {Response | Promise<Response>}
 */
export function route(request, _env) {
  const { pathname } = new URL(request.url);
  if (pathname.startsWith('/api/room/')) return room(request, pathname.slice('/api/room/'.length));
  if (pathname === '/api' || pathname.startsWith('/api/')) return error('not-found');
  return new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
}

/**
 * The Worker's handler (index.js): every call that is no static file of the app. An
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
