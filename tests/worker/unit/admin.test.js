// Unit tests of the admin area (worker/src/admin.js; T-212): the rate limit first, then
// the admin token, then the domain, and one log line per call. Node's own Request and
// Response stand in for the Workers runtime; a fake stands in for the Rate Limiting
// binding. The area in the runtime, with the binding of wrangler.jsonc, is tested in
// tests/worker/runtime/admin.test.js.

import { afterEach, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { MIN_TOKEN_LENGTH, hasAdminToken, tokenOf } from '../../../worker/src/admin.js';
import { route } from '../../../worker/src/router.js';
import { hashKey } from '../../../worker/src/band-key.js';
import { LIMITS } from '../../../worker/src/limits.js';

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

// The domain `room` (worker/src/admin-room.js; T-213, T-214, T-215) with a fake Lobby and rooms;
// the same in the runtime with the real Durable Objects: tests/worker/runtime/admin-keys.test.js
// admin-rooms.test.js and daily-stats.test.js.

/** A fake of the Worker's bindings: a Lobby that records its calls, and rooms that end or fail. */
function fakeRooms({ revoked = { revokedAt: 0, roomIds: [] }, rooms = [], failing = [] } = {}) {
  const calls = [];
  const lobby = {
    createKey: async (hash, validUntil) => { calls.push(['createKey', hash, validUntil]); return { label: 'K-004', createdAt: Date.UTC(2026, 11, 21) }; },
    listKeys: async () => { calls.push(['listKeys']); return [{ label: 'K-001', createdAt: 0, revokedAt: null, validUntil: null, liveRooms: 1, roomsCreated: 3, lastUsedDay: '2026-12-20' }]; },
    setValidUntil: async (label, validUntil) => { calls.push(['setValidUntil', label, validUntil]); return label !== 'K-404'; },
    revokeKey: async (label) => { calls.push(['revokeKey', label]); return label === 'K-404' ? null : revoked; },
    listRooms: async () => { calls.push(['listRooms']); return rooms; },
    dailyStats: async (days) => { calls.push(['dailyStats', days]); return { from: '2026-12-21', to: '2026-12-22', stats: [] }; },
    freePin: async (pin, id) => { calls.push(['freePin', pin, id]); return false; },
  };
  return {
    calls,
    env: {
      ADMIN_TOKEN: TOKEN,
      ADMIN_LIMIT: fakeLimit(),
      LOBBY: { getByName: () => lobby },
      ROOM: {
        idFromString: (id) => id,
        get: (id) => ({ end: async () => { calls.push(['end', id]); if (failing.includes(id)) throw new Error('unreachable'); } }),
      },
    },
  };
}

const admin = (path, method = 'GET') => call(path, { method, authorization: `Bearer ${TOKEN}` });

test('a new key is shown once with its label; the Lobby gets only its hash', async () => {
  const { calls, env } = fakeRooms();
  const response = await route(admin('/api/admin/room/keys?until=2999-12-31', 'POST'), env);
  assert.equal(response.status, 201);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  const body = await response.json();
  assert.match(body.key, /^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  assert.deepEqual({ ...body, key: undefined }, { key: undefined, label: 'K-004', createdAt: '2026-12-21T00:00:00.000Z', validUntil: '2999-12-31' });
  assert.deepEqual(calls, [['createKey', await hashKey(body.key), '2999-12-31']]);
  assert.ok(lines.length > 0 && !JSON.stringify(lines).includes(body.key), 'the key is never logged');
});

test('the list of keys shows times in ISO and no hash', async () => {
  const { env } = fakeRooms();
  const response = await route(admin('/api/admin/room/keys'), env);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { keys: [{ label: 'K-001', createdAt: '1970-01-01T00:00:00.000Z', revokedAt: null, validUntil: null, liveRooms: 1, roomsCreated: 3, lastUsedDay: '2026-12-20' }] });
});

test('a new key is valid for 3 months unless the call says a day or never', async () => {
  const { env } = fakeRooms();
  const made = async (query) => (await (await route(admin(`/api/admin/room/keys${query}`, 'POST'), env)).json()).validUntil;
  const usual = new Date();
  usual.setUTCMonth(usual.getUTCMonth() + 3);
  assert.equal(await made(''), usual.toISOString().slice(0, 10));
  assert.equal(await made('?until=never'), null);
  const today = new Date().toISOString().slice(0, 10);
  assert.equal(await made(`?until=${today}`), today, 'today is still a day to come');
});

test('the last day of a key changes to a day or never; an unknown or revoked key is not-found', async () => {
  const { calls, env } = fakeRooms();
  const change = (label, until) => route(admin(`/api/admin/room/keys/${label}/validity?until=${until}`, 'POST'), env);
  const response = await change('K-002', '2999-12-31');
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { label: 'K-002', validUntil: '2999-12-31' });
  assert.deepEqual(await (await change('K-002', 'never')).json(), { label: 'K-002', validUntil: null });
  assert.equal((await change('K-404', 'never')).status, 404);
  assert.deepEqual(calls, [['setValidUntil', 'K-002', '2999-12-31'], ['setValidUntil', 'K-002', null], ['setValidUntil', 'K-404', null]]);
});

test('a last day that is not real or has passed is a bad request, for a new key and a change', async () => {
  const { calls, env } = fakeRooms();
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  for (const until of ['', yesterday, '2999-02-30', '2999-13-01', '2999-1-1', '31.12.2999', '2999-12-31T00:00', 'Never', '%202999-12-31']) {
    for (const path of ['keys', 'keys/K-002/validity']) {
      const refused = await route(admin(`/api/admin/room/${path}?until=${until}`, 'POST'), env);
      assert.equal(refused.status, 400, `${path} ${until}`);
      assert.deepEqual(await refused.json(), { error: { code: 'bad-request' } });
    }
  }
  assert.equal((await route(admin('/api/admin/room/keys/K-002/validity', 'POST'), env)).status, 400, 'a change must say the day');
  assert.deepEqual(calls, []);
});

test('revoking ends the rooms the Lobby gave and counts the ones it could not reach', async () => {
  const { calls, env } = fakeRooms({ revoked: { revokedAt: Date.UTC(2026, 11, 21, 20), roomIds: ['a', 'b'] }, failing: ['b'] });
  const response = await route(admin('/api/admin/room/keys/K-002/revoke', 'POST'), env);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { label: 'K-002', revokedAt: '2026-12-21T20:00:00.000Z', roomsEnded: 1, roomsNotEnded: 1 });
  assert.deepEqual(calls, [['revokeKey', 'K-002'], ['end', 'a'], ['end', 'b']]);
  assert.ok(lines.some(([level]) => level === 'error'), 'the room not reached is logged');
});

test('an unknown key label is not-found; a path that is no label never reaches the Lobby', async () => {
  const { calls, env } = fakeRooms();
  assert.equal((await route(admin('/api/admin/room/keys/K-404/revoke', 'POST'), env)).status, 404);
  for (const path of ['/api/admin/room', '/api/admin/room/', '/api/admin/room/key', '/api/admin/room/keys/', '/api/admin/room/keys/K-002', '/api/admin/room/keys/k-002/revoke', '/api/admin/room/keys/K-2/revoke', '/api/admin/room/keys/-/revoke', '/api/admin/room/keys/K-002/revoke/x']) {
    const response = await route(admin(path, 'POST'), env);
    assert.equal(response.status, 404, path);
    assert.deepEqual(await response.json(), { error: { code: 'not-found' } });
  }
  assert.deepEqual(calls, [['revokeKey', 'K-404']]);
});

test('each address of keys takes only its methods', async () => {
  const { calls, env } = fakeRooms();
  for (const [path, method, allow] of [['/api/admin/room/keys', 'DELETE', 'GET, POST'], ['/api/admin/room/keys', 'PUT', 'GET, POST'], ['/api/admin/room/keys/K-002/revoke', 'GET', 'POST'], ['/api/admin/room/keys/K-002/validity', 'GET', 'POST']]) {
    const response = await route(admin(path, method), env);
    assert.equal(response.status, 405, `${method} ${path}`);
    assert.equal(response.headers.get('allow'), allow);
  }
  assert.deepEqual(calls, []);
});

const ROOM_ID = 'a1'.repeat(32);
const LIVE = { id: ROOM_ID, pin: '4821', name: 'Friday gig', keyLabel: 'K-008', createdAt: 0, endsAt: 24 * 60 * 60 * 1000 };

test('the list of live rooms shows times in ISO', async () => {
  const { env } = fakeRooms({ rooms: [LIVE] });
  const response = await route(admin('/api/admin/room/rooms'), env);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { rooms: [{ ...LIVE, createdAt: '1970-01-01T00:00:00.000Z', endsAt: '1970-01-02T00:00:00.000Z' }] });
});

test('closing ends the room first, then drops an entry it may have left; a room not live is not-found', async () => {
  const { calls, env } = fakeRooms({ rooms: [LIVE] });
  const response = await route(admin(`/api/admin/room/rooms/${ROOM_ID}/close`, 'POST'), env);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { id: ROOM_ID, pin: '4821', name: 'Friday gig', keyLabel: 'K-008' });
  assert.deepEqual(calls, [['listRooms'], ['end', ROOM_ID], ['freePin', '4821', ROOM_ID]]);

  calls.length = 0;
  assert.equal((await route(admin(`/api/admin/room/rooms/${'b2'.repeat(32)}/close`, 'POST'), env)).status, 404);
  assert.deepEqual(calls, [['listRooms']], 'no room is touched');
});

test('a room that cannot be reached keeps its entry, so closing can be tried again', async () => {
  const { calls, env } = fakeRooms({ rooms: [LIVE], failing: [ROOM_ID] });
  await assert.rejects(route(admin(`/api/admin/room/rooms/${ROOM_ID}/close`, 'POST'), env), /unreachable/);
  assert.deepEqual(calls, [['listRooms'], ['end', ROOM_ID]]);
});

test('live rooms take only their methods and a room\'s id, never a PIN', async () => {
  const { calls, env } = fakeRooms({ rooms: [LIVE] });
  for (const [path, method, allow] of [['/api/admin/room/rooms', 'POST', 'GET'], [`/api/admin/room/rooms/${ROOM_ID}/close`, 'GET', 'POST']]) {
    const response = await route(admin(path, method), env);
    assert.equal(response.status, 405, `${method} ${path}`);
    assert.equal(response.headers.get('allow'), allow);
  }
  for (const path of ['rooms/', 'rooms/4821/close', `rooms/${ROOM_ID}`, `rooms/${ROOM_ID}/close/x`]) {
    assert.equal((await route(admin(`/api/admin/room/${path}`, 'POST'), env)).status, 404, path);
  }
  assert.deepEqual(calls, []);
});

test('the statistics take 1 to 800 days, 30 when not said, and anything else is a bad request', async () => {
  const { calls, env } = fakeRooms();
  const response = await route(admin('/api/admin/room/stats?days=2'), env);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { from: '2026-12-21', to: '2026-12-22', stats: [] });
  for (const query of ['', '?days=1', `?days=${LIMITS.statsDays}`]) assert.equal((await route(admin(`/api/admin/room/stats${query}`), env)).status, 200, query);
  assert.deepEqual(calls, [['dailyStats', 2], ['dailyStats', 30], ['dailyStats', 1], ['dailyStats', LIMITS.statsDays]]);

  calls.length = 0;
  for (const days of ['', '0', '-1', '1.5', '7x', '1e2', '%207', String(LIMITS.statsDays + 1), '9'.repeat(400)]) {
    const refused = await route(admin(`/api/admin/room/stats?days=${days}`), env);
    assert.equal(refused.status, 400, days);
    assert.deepEqual(await refused.json(), { error: { code: 'bad-request' } });
  }
  const wrongMethod = await route(admin('/api/admin/room/stats', 'POST'), env);
  assert.equal(wrongMethod.status, 405);
  assert.equal(wrongMethod.headers.get('allow'), 'GET');
  assert.equal((await route(admin('/api/admin/room/stats/'), env)).status, 404);
  assert.deepEqual(calls, []);
});

test('the domain room needs the token like every other', async () => {
  const { calls, env } = fakeRooms();
  for (const [path, method] of [['/api/admin/room/keys', 'POST'], ['/api/admin/room/keys', 'GET'], ['/api/admin/room/keys/K-001/revoke', 'POST'], ['/api/admin/room/keys/K-001/validity?until=never', 'POST'], ['/api/admin/room/rooms', 'GET'], ['/api/admin/room/stats', 'GET'], [`/api/admin/room/rooms/${ROOM_ID}/close`, 'POST']]) {
    assert.equal((await route(call(path, { method, authorization: 'Bearer wrong' }), env)).status, 401);
  }
  assert.deepEqual(calls, []);
});

test('a domain that fails is still in the audit with 500', async () => {
  const { env } = fakeRooms();
  env.LOBBY = { getByName: () => ({ listKeys: async () => { throw new Error('Lobby not reached'); } }) };
  const response = await route(admin('/api/admin/room/keys'), env).catch(() => null);
  assert.equal(response, null, 'route throws; handle answers unavailable');
  assert.deepEqual(lines.filter(([level]) => level === 'log'), [['log', { admin: { method: 'GET', path: '/api/admin/room/keys', status: 500 } }]]);
});
