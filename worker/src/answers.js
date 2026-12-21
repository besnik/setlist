// The JSON answers of the server's API (live-room.md, *Messages*; ADR P-0016): every
// answer is JSON and never cached, and every error has the one format
// `{ "error": { "code": … } }`. Apart from the router, so the routes (e.g.
// create-room.js) use them without importing the router back.

import { ERRORS } from './limits.js';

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
