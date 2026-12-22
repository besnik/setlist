// The admin area of the server `/api/admin/…` (live-room.md, *Back office*; ADR P-0016;
// T-212): one door for every present and later domain of the admin API. Every call
// passes, in this order, before any domain is reached:
//   1. the rate limit of its address (the Rate Limiting binding `ADMIN_LIMIT`,
//      LIMITS.adminCallsPerAddressPerMinute), counted for every call, so a flood of
//      wrong tokens is stopped before any work;
//   2. the admin token: `Authorization: Bearer <token>`, compared with the Worker's
//      secret `ADMIN_TOKEN` (set by the CEO in Cloudflare, never in the repository) by
//      their hashes in constant time. No secret set, or a secret too short, closes the
//      area: every call is refused;
//   3. the domain: `/api/admin/<domain>/…`, one handler per domain (`DOMAINS`).
// So a caller without the token learns nothing, not even which domains exist.
//
// Logging: every call of the area is logged as one line `{ admin: { method, path,
// status } }` in Workers Logs, the audit of the admin's operations. The token travels
// only in the header `authorization`, whose value Cloudflare redacts; the address is
// never logged by this code (Cloudflare's own log of the call holds it, 7 days).

import { addressOf } from './address.js';
import { adminRoom } from './admin-room.js';
import { error, json } from './answers.js';
import { sameHash, sha256Hex } from './token.js';

/** The prefix of the area's addresses. */
export const ADMIN_PREFIX = '/api/admin/';

/** The shortest admin token the area accepts: a weaker secret closes the area. */
export const MIN_TOKEN_LENGTH = 32;

/**
 * `GET /api/admin/check`: the token is right. No domain: it lets the skill and the CEO
 * try the token (T-216) without touching any data.
 * @param {Request} request
 * @returns {Response}
 */
function check(request) {
  if (request.method !== 'GET') return error('method', { headers: { allow: 'GET' } });
  return json(200, { status: 'ok' });
}

/**
 * The domains of the admin API, by the first part of the path after `/api/admin/`; each
 * gets the call, the rest of its path and the Worker's bindings: `room`, the live room's
 * (admin-room.js: keys, T-213, and live rooms, T-214; statistics, T-215, come there too).
 * @type {Map<string, (request: Request, path: string, env: object) => Response | Promise<Response>>}
 */
export const DOMAINS = new Map([
  ['check', check],
  ['room', adminRoom],
]);

/**
 * The admin token of a call: the value of `Authorization: Bearer <token>`, or null.
 * @param {Request} request
 * @returns {string | null}
 */
export function tokenOf(request) {
  const match = /^Bearer ([\x21-\x7e]+)$/.exec(request.headers.get('authorization') ?? '');
  return match ? match[1] : null;
}

/**
 * Whether a call carries the admin token. False whenever the Worker has no usable
 * secret, so a missing secret never opens the area.
 * @param {Request} request
 * @param {object} env the Worker's bindings, with the secret `ADMIN_TOKEN`
 * @returns {Promise<boolean>}
 */
export async function hasAdminToken(request, env) {
  const secret = env.ADMIN_TOKEN;
  if (typeof secret !== 'string' || secret.length < MIN_TOKEN_LENGTH) {
    console.warn('The admin area is closed: the secret ADMIN_TOKEN is not set or shorter than', MIN_TOKEN_LENGTH, 'characters.');
    return false;
  }
  const token = tokenOf(request);
  if (token === null) return false;
  // The hashes have one length whatever was sent, so the comparison takes the same time.
  return sameHash(await sha256Hex(token), await sha256Hex(secret));
}

/**
 * Whether the address of a call is still within its rate limit. Without the binding
 * (a wrong configuration) the area is closed rather than open without a limit.
 * @param {Request} request
 * @param {object} env the Worker's bindings, with the Rate Limiting binding `ADMIN_LIMIT`
 * @returns {Promise<boolean | null>} null when the binding is missing
 */
async function withinLimit(request, env) {
  if (typeof env.ADMIN_LIMIT?.limit !== 'function') return null;
  const { success } = await env.ADMIN_LIMIT.limit({ key: addressOf(request) });
  return success === true;
}

/**
 * Answers a call of the area, without the log line.
 * @param {Request} request
 * @param {string} path the path after `/api/admin/`
 * @param {object} env the Worker's bindings
 * @returns {Promise<Response>}
 */
async function answer(request, path, env) {
  const limit = await withinLimit(request, env);
  if (limit === null) {
    console.error('The admin area is closed: the Rate Limiting binding ADMIN_LIMIT is missing.');
    return error('unavailable');
  }
  if (!limit) return error('too-many-tries');
  if (!(await hasAdminToken(request, env))) return error('unauthorized', { headers: { 'www-authenticate': 'Bearer' } });
  const slash = path.indexOf('/');
  const domain = DOMAINS.get(slash < 0 ? path : path.slice(0, slash));
  return domain ? domain(request, slash < 0 ? '' : path.slice(slash + 1), env) : error('not-found');
}

/**
 * The admin area: every call of `/api/admin/…` (router.js), logged with its outcome.
 * @param {Request} request
 * @param {string} path the path after `/api/admin/`
 * @param {object} env the Worker's bindings
 * @returns {Promise<Response>}
 */
export async function admin(request, path, env) {
  const log = (status) => console.log({ admin: { method: request.method, path: ADMIN_PREFIX + path, status } });
  let response;
  try {
    response = await answer(request, path, env);
  } catch (failure) {
    // A domain that fails (e.g. the Lobby not reached) is still in the audit; the router
    // logs the error and answers `unavailable` (500).
    log(500);
    throw failure;
  }
  log(response.status);
  return response;
}
