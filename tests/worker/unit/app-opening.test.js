// Unit tests of the counted openings of the app (worker/src/app-opening.js; T-292), called
// through the server's handler. Stubs stand in for Cloudflare's static files and dataset.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handle } from '../../../worker/src/router.js';
import { SERVICE_WORKER_PATH } from '../../../worker/src/app-opening.js';

const PHONE = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36';

/** Asks for sw.js as a browser does; `cf` is what Cloudflare adds to a request. */
function ask({ method = 'GET', headers = {}, cf = { country: 'SK' } } = {}) {
  const request = new Request(`https://setlist.example${SERVICE_WORKER_PATH}`, {
    method, headers: { 'service-worker': 'script', 'user-agent': PHONE, 'cf-connecting-ip': '192.0.2.7', ...headers },
  });
  return Object.assign(request, { cf });
}

/** The server's bindings: the static files answer `file`, the dataset keeps its points. */
function bindings(file = new Response('worker'), write = (points, point) => points.push(point)) {
  const points = [];
  const asked = [];
  return {
    points,
    asked,
    env: {
      ASSETS: { fetch: async (request) => { asked.push(request); return file; } },
      OPENINGS: { writeDataPoint: (point) => write(points, point) },
    },
  };
}

test('an opening keeps the country, device, system and browser, and nothing else', async () => {
  const { env, points } = bindings();
  await handle(ask(), env);
  assert.deepEqual(points, [{ indexes: ['opening'], blobs: ['SK', 'phone', 'Android', 'Chrome'] }]);
});

test('a country Cloudflare does not know is unknown', async () => {
  const { env, points } = bindings();
  for (const cf of [null, {}, { country: 'XX' }, { country: 'T1' }]) await handle(ask({ cf }), env);
  assert.deepEqual(points.map(({ blobs }) => blobs[0]), Array(4).fill('unknown'));
});

test('only a browser that asks for its service worker is counted; every request gets the file', async () => {
  const { env, points, asked } = bindings();
  await handle(ask({ headers: { 'service-worker': '' } }), env);
  await handle(ask({ method: 'HEAD' }), env);
  assert.equal(points.length, 0);
  assert.equal(asked.length, 2);
});

test('the file is served unchanged, also a 304, without a dataset and when the counting fails', async (t) => {
  t.mock.method(console, 'error', () => {});
  const failing = () => { throw new Error('no dataset today'); };
  for (const file of [new Response('worker', { headers: { etag: '"1"' } }), new Response(null, { status: 304 })]) {
    const request = ask({ headers: { 'if-none-match': '"1"' } });
    const { env, asked } = bindings(file, failing);
    assert.equal(await handle(request, env), file);
    assert.equal(asked[0], request, 'the request goes on whole, with its If-None-Match');
    assert.equal(await handle(request, { ASSETS: env.ASSETS }), file);
  }
  assert.equal(console.error.mock.callCount(), 2);
});
