// Unit tests of the server's entry and router (worker/src/index.js, router.js; T-200): the
// health check, the protocol version, and what answers outside the app's API.
// Node's own Request and Response stand in for the Workers runtime; tooling that runs
// the server with Durable Objects comes with T-201.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as entry from '../../../worker/src/index.js';
import { MIN_PROTOCOL, PROTOCOL, PROTOCOL_HEADER, protocolOf, route } from '../../../worker/src/router.js';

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

test('an unknown address under /api/ is a JSON 404', async () => {
  for (const path of ['/api/room/nothing', '/api', '/api/', '/api/other', '/api/admin/room/keys']) {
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
  const response = await entry.default.fetch(broken, {});
  assert.equal(response.status, 500);
  assert.deepEqual(await response.json(), { error: { code: 'unavailable' } });
  assert.equal(logged.mock.callCount(), 1);
});

test('the entry exports only what the runtime takes as a handler', () => {
  // workerd refuses to start when the entry module exports a constant or a plain function.
  assert.deepEqual(Object.keys(entry), ['default']);
});
