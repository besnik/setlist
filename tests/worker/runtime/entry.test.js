// The server's entry in Cloudflare's own runtime (worker/src/index.js; T-201): the
// Worker starts in workerd with the settings of wrangler.jsonc and answers its API.
// The router's rules in detail are tested without the runtime (tests/worker/unit).

import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { PROTOCOL, PROTOCOL_HEADER } from '../../../worker/src/router.js';
import { SERVICE_WORKER_PATH } from '../../../worker/src/app-opening.js';
import { readWranglerConfig, startServer } from '../server.js';

let server;
before(async () => { server = await startServer(); });
after(() => server?.dispose());

test('the Worker starts in workerd and answers the health check', async () => {
  const response = await server.fetch('/api/room/health');
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal((await response.json()).protocol, PROTOCOL);
});

test('an unknown address of the API is a JSON 404 in the runtime too', async () => {
  const response = await server.fetch('/api/room/nothing', { headers: { [PROTOCOL_HEADER]: String(PROTOCOL) } });
  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), { error: { code: 'not-found' } });
});

test('a preview has the same Durable Object bindings as production (it inherits none)', () => {
  const config = readWranglerConfig();
  assert.deepEqual(config.previews?.durable_objects?.bindings, config.durable_objects.bindings);
});

test('production is only on its own domain, attached outside the repository; previews are on workers.dev (T-295)', () => {
  const config = readWranglerConfig();
  assert.equal(config.workers_dev, false);
  assert.equal(config.preview_urls, true);
  // The token of GitHub Actions may not change domains: with a route here the deploy fails.
  assert.equal(config.routes ?? config.route, undefined);
});

test('only sw.js of the app goes through the code, and only production counts openings (T-292)', () => {
  const config = readWranglerConfig();
  assert.deepEqual(config.assets.run_worker_first, [SERVICE_WORKER_PATH]);
  assert.equal(config.assets.binding, 'ASSETS');
  assert.equal(config.analytics_engine_datasets[0].binding, 'OPENINGS');
  assert.equal(config.previews.analytics_engine_datasets, undefined);
});
