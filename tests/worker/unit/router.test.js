// Unit tests of the server's router and handler (worker/src/router.js; T-200): the
// health check, the protocol version, and what answers outside the app's API.
// Node's own Request and Response stand in for the Workers runtime; the entry and the
// Durable Objects are tested in the runtime (tests/worker/runtime).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MIN_PROTOCOL, PROTOCOL, PROTOCOL_HEADER, handle, protocolOf, protocolOfVersion, route } from '../../../worker/src/router.js';

const ORIGIN = 'https://setlist.example';

function call(path, { method = 'GET', protocol } = {}) {
  const headers = protocol === undefined ? {} : { [PROTOCOL_HEADER]: String(protocol) };
  return new Request(ORIGIN + path, { method, headers });
}

test('the health check answers with the protocol, never cached, without a protocol header', async () => {
  const response = await route(call('/api/room/health'), {});
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /^application\/json/);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await response.json(), { status: 'ok', protocol: PROTOCOL, minProtocol: MIN_PROTOCOL });
});

test('the health check takes only GET and HEAD', async () => {
  assert.equal((await route(call('/api/room/health', { method: 'HEAD' }), {})).status, 200);
  const response = await route(call('/api/room/health', { method: 'POST' }), {});
  assert.equal(response.status, 405);
  assert.equal(response.headers.get('allow'), 'GET, HEAD');
  assert.deepEqual(await response.json(), { error: { code: 'method' } });
});

test('the protocol version is read from its header', () => {
  const at = (value) => protocolOf(call('/api/room/x', { protocol: value }));
  assert.equal(protocolOf(call('/api/room/x')), 'update');
  assert.equal(at(PROTOCOL), 'ok');
  assert.equal(at(MIN_PROTOCOL), 'ok');
  assert.equal(at(MIN_PROTOCOL - 1), 'update');
  assert.equal(at(PROTOCOL + 1), 'unsupported');
  for (const bad of ['', 'one', '1.5', '-1', '1e3', '9999999']) assert.equal(at(bad), 'update', bad);
});

test('a call of the app API without a served protocol is refused before any route', async () => {
  const old = await route(call('/api/room/create', { method: 'POST' }), {});
  assert.equal(old.status, 426);
  assert.deepEqual(await old.json(), { error: { code: 'update' } });
  const newer = await route(call('/api/room/create', { method: 'POST', protocol: PROTOCOL + 1 }), {});
  assert.equal(newer.status, 400);
  assert.deepEqual(await newer.json(), { error: { code: 'unavailable' } });
});

// `/api/admin/…` is the admin area, behind its token (tests/worker/unit/admin.test.js).
test('an unknown address under /api/ is a JSON 404', async () => {
  for (const path of ['/api/room/nothing', '/api', '/api/', '/api/other', '/api/admin']) {
    const response = await route(call(path, { protocol: PROTOCOL }), {});
    assert.equal(response.status, 404, path);
    assert.deepEqual(await response.json(), { error: { code: 'not-found' } }, path);
  }
});

test('an address outside /api/ that is no file of the app is a plain 404', async () => {
  for (const path of ['/missing.html', '/apix', '/room/health']) {
    const response = await route(call(path), {});
    assert.equal(response.status, 404, path);
    assert.match(response.headers.get('content-type'), /^text\/plain/);
  }
});

test('an unexpected error is logged and answered as unavailable', async (t) => {
  const logged = t.mock.method(console, 'error', () => {});
  const broken = new Request(ORIGIN + '/api/room/health');
  Object.defineProperty(broken, 'url', { get() { throw new Error('boom'); } });
  const response = await handle(broken, {});
  assert.equal(response.status, 500);
  assert.deepEqual(await response.json(), { error: { code: 'unavailable' } });
  assert.equal(logged.mock.callCount(), 1);
});

test('create takes only POST, and no band access key is refused before the body or the Lobby', async () => {
  // No bindings: a call that reached the Lobby would fail with `unavailable`.
  const get = await route(call('/api/room/create', { protocol: PROTOCOL }), {});
  assert.equal(get.status, 405);
  assert.equal(get.headers.get('allow'), 'POST');
  for (const key of [undefined, '', 'K7QF-2MZD-9XP', 'not a key']) {
    const headers = { [PROTOCOL_HEADER]: String(PROTOCOL), ...(key !== undefined && { 'x-band-key': key }) };
    const response = await handle(new Request(`${ORIGIN}/api/room/create`, { method: 'POST', headers, body: 'x' }), {});
    assert.equal(response.status, 403, String(key));
    assert.deepEqual(await response.json(), { error: { code: 'key-invalid' } });
  }
});

test('the protocol of a WebSocket is read from `v` of its address, by the same rule', () => {
  assert.equal(protocolOfVersion(String(PROTOCOL)), 'ok');
  assert.equal(protocolOfVersion(String(PROTOCOL + 1)), 'unsupported');
  for (const bad of [null, '', '0', 'one', '1.5']) assert.equal(protocolOfVersion(bad), 'update', String(bad));
});

test('the socket takes only GET with the WebSocket upgrade, without the Lobby', async () => {
  // No bindings: a call that reached the Lobby would fail with `unavailable`.
  const posted = await handle(call(`/api/room/socket?v=${PROTOCOL}&pin=4821`, { method: 'POST' }), {});
  assert.equal(posted.status, 405);
  assert.equal(posted.headers.get('allow'), 'GET');
  const plain = await handle(call(`/api/room/socket?v=${PROTOCOL}&pin=4821`), {});
  assert.equal(plain.status, 400);
  assert.deepEqual(await plain.json(), { error: { code: 'bad-request' } });
});

test('the socket is refused to a page of another origin, before the Lobby', async () => {
  const connect = (origin, env) => handle(new Request(`${ORIGIN}/api/room/socket?v=${PROTOCOL}&pin=4821`, {
    headers: { upgrade: 'websocket', ...(origin === undefined ? {} : { origin }) },
  }), env);
  let asked = 0;
  // The Lobby counts what it is asked; its answer leads to a room that only says it was reached.
  const env = {
    LOBBY: { getByName: () => ({ findRoom: async () => { asked += 1; return { roomId: 'room' }; } }) },
    ROOM: { idFromString: (id) => id, get: () => ({ fetch: async () => new Response('the room') }) },
  };
  // Another site, another scheme or port, a page without an origin of its own (`null`).
  for (const origin of ['https://other.example', 'http://setlist.example', `${ORIGIN}:8443`, 'https://setlist.example.other.example', 'null']) {
    const response = await connect(origin, env);
    assert.equal(response.status, 403, origin);
    assert.deepEqual(await response.json(), { error: { code: 'not-allowed' } });
  }
  assert.equal(asked, 0);
  // The app's own page, and a caller that is no browser (it could write any origin).
  for (const origin of [ORIGIN, undefined]) assert.equal(await (await connect(origin, env)).text(), 'the room');
  assert.equal(asked, 2);
});
