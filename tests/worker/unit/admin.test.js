// Unit tests of the admin area (worker/src/admin.js; T-212): the rate limit first, then
// the admin token, then the domain, and one log line per call. Node's own Request and
// Response stand in for the Workers runtime; a fake stands in for the Rate Limiting
// binding. The area in the runtime, with the binding of wrangler.jsonc, is tested in
// tests/worker/runtime/admin.test.js.

import { afterEach, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { MIN_TOKEN_LENGTH, hasAdminToken, tokenOf } from '../../../worker/src/admin.js';
import { route } from '../../../worker/src/router.js';

const ORIGIN = 'https://setlist.example';
const TOKEN = 'a'.repeat(MIN_TOKEN_LENGTH);

/** A fake of the Rate Limiting binding: lets `free` calls through, and keeps the keys it was asked. */
function fakeLimit(free = Infinity) {
  const keys = [];
  return { keys, limit: async ({ key }) => { keys.push(key); return { success: keys.length <= free }; } };
}

function call(path, { method = 'GET', authorization, address = '192.0.2.7' } = {}) {
  const headers = { 'cf-connecting-ip': address };
  if (authorization !== undefined) headers.authorization = authorization;
  return new Request(ORIGIN + path, { method, headers });
}

let lines;
let originals;
beforeEach(() => {
  lines = [];
  originals = { log: console.log, warn: console.warn, error: console.error };
  console.log = (...args) => lines.push(['log', ...args]);
  console.warn = (...args) => lines.push(['warn', ...args]);
  console.error = (...args) => lines.push(['error', ...args]);
});
afterEach(() => Object.assign(console, originals));

test('the right token opens the area: the check answers ok', async () => {
  const response = await route(call('/api/admin/check', { authorization: `Bearer ${TOKEN}` }), { ADMIN_TOKEN: TOKEN, ADMIN_LIMIT: fakeLimit() });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await response.json(), { status: 'ok' });
});

test('no token, a wrong token or another scheme is refused unauthorized, and so is every domain', async () => {
  const env = { ADMIN_TOKEN: TOKEN, ADMIN_LIMIT: fakeLimit() };
  for (const authorization of [undefined, '', 'Bearer', `Bearer ${TOKEN}x`, `Bearer ${TOKEN.slice(1)}`, `Basic ${TOKEN}`, `bearer ${TOKEN}`, `Bearer  ${TOKEN}`]) {
    for (const path of ['/api/admin/check', '/api/admin/keys', '/api/admin/']) {
      const response = await route(call(path, { authorization }), env);
      assert.equal(response.status, 401, `${path} ${authorization}`);
      assert.equal(response.headers.get('www-authenticate'), 'Bearer');
      assert.deepEqual(await response.json(), { error: { code: 'unauthorized' } });
    }
  }
});

test('an unknown domain is a 404 only behind the token', async () => {
  const env = { ADMIN_TOKEN: TOKEN, ADMIN_LIMIT: fakeLimit() };
  for (const path of ['/api/admin/nothing', '/api/admin/nothing/more', '/api/admin/']) {
    const response = await route(call(path, { authorization: `Bearer ${TOKEN}` }), env);
    assert.equal(response.status, 404, path);
    assert.deepEqual(await response.json(), { error: { code: 'not-found' } });
  }
});

test('an encoded or doubled path never passes the token, and behind it finds no domain', async () => {
  const env = { ADMIN_TOKEN: TOKEN, ADMIN_LIMIT: fakeLimit() };
  for (const path of ['/api/admin/%63heck', '/api/admin//check', '/api/admin/Check']) {
    assert.equal((await route(call(path), env)).status, 401, path);
    assert.equal((await route(call(path, { authorization: `Bearer ${TOKEN}` }), env)).status, 404, path);
  }
});

test('the check takes only GET', async () => {
  const response = await route(call('/api/admin/check', { method: 'POST', authorization: `Bearer ${TOKEN}` }), { ADMIN_TOKEN: TOKEN, ADMIN_LIMIT: fakeLimit() });
  assert.equal(response.status, 405);
  assert.equal(response.headers.get('allow'), 'GET');
});

test('without a secret, or with one too short, the area is closed even for that very text', async () => {
  for (const secret of [undefined, '', 'short', 'a'.repeat(MIN_TOKEN_LENGTH - 1)]) {
    const env = { ADMIN_LIMIT: fakeLimit(), ...(secret === undefined ? {} : { ADMIN_TOKEN: secret }) };
    const response = await route(call('/api/admin/check', { authorization: `Bearer ${secret ?? ''}` }), env);
    assert.equal(response.status, 401, String(secret));
  }
  assert.ok(lines.some(([level, text]) => level === 'warn' && /ADMIN_TOKEN/.test(text)), 'a closed area is logged');
});

test('every call is counted by its address before the token: past the limit it is refused too-many-tries', async () => {
  const limit = fakeLimit(2);
  const env = { ADMIN_TOKEN: TOKEN, ADMIN_LIMIT: limit };
  assert.equal((await route(call('/api/admin/check', { authorization: 'Bearer wrong' }), env)).status, 401);
  assert.equal((await route(call('/api/admin/check', { authorization: `Bearer ${TOKEN}` }), env)).status, 200);
  const response = await route(call('/api/admin/check', { authorization: `Bearer ${TOKEN}` }), env);
  assert.equal(response.status, 429);
  assert.deepEqual(await response.json(), { error: { code: 'too-many-tries' } });
  assert.deepEqual(limit.keys, ['192.0.2.7', '192.0.2.7', '192.0.2.7']);
  // An IPv6 address is counted by its /64 (address.js).
  await route(call('/api/admin/check', { address: '2001:db8:1:2:3:4:5:6' }), env);
  assert.equal(limit.keys.at(-1), '2001:db8:1:2');
});

test('without the Rate Limiting binding the area is closed, not open without a limit', async () => {
  const response = await route(call('/api/admin/check', { authorization: `Bearer ${TOKEN}` }), { ADMIN_TOKEN: TOKEN });
  assert.equal(response.status, 500);
  assert.deepEqual(await response.json(), { error: { code: 'unavailable' } });
  assert.ok(lines.some(([level, text]) => level === 'error' && /ADMIN_LIMIT/.test(text)));
});

test('every call is logged with its method, path and status, never with the token', async () => {
  const env = { ADMIN_TOKEN: TOKEN, ADMIN_LIMIT: fakeLimit() };
  await route(call('/api/admin/check', { authorization: `Bearer ${TOKEN}` }), env);
  await route(call('/api/admin/keys', { method: 'POST', authorization: 'Bearer guess-of-a-token' }), env);
  const logged = lines.filter(([level]) => level === 'log').map(([, entry]) => entry);
  assert.deepEqual(logged, [
    { admin: { method: 'GET', path: '/api/admin/check', status: 200 } },
    { admin: { method: 'POST', path: '/api/admin/keys', status: 401 } },
  ]);
  const text = JSON.stringify(lines);
  assert.ok(!text.includes(TOKEN) && !text.includes('guess-of-a-token') && !text.includes('192.0.2.7'));
});

test('the app\'s API is not the admin area: /api/admin without its slash is a plain 404', async () => {
  const response = await route(call('/api/admin', { authorization: `Bearer ${TOKEN}` }), { ADMIN_TOKEN: TOKEN, ADMIN_LIMIT: fakeLimit() });
  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), { error: { code: 'not-found' } });
  assert.equal(lines.length, 0);
});

test('the token is read only from Authorization: Bearer', async () => {
  const at = (authorization) => tokenOf(new Request(ORIGIN, { headers: authorization === undefined ? {} : { authorization } }));
  assert.equal(at(`Bearer ${TOKEN}`), TOKEN);
  assert.equal(at(undefined), null);
  assert.equal(at(`Bearer ${TOKEN} more`), null);
  assert.equal(await hasAdminToken(new Request(ORIGIN, { headers: { 'x-admin-token': TOKEN } }), { ADMIN_TOKEN: TOKEN }), false);
});
