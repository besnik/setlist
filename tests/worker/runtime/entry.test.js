// The server's entry in Cloudflare's own runtime (worker/src/index.js; T-201): the
// Worker starts in workerd with the settings of wrangler.jsonc and answers its API.
// The router's rules in detail are tested without the runtime (tests/worker/unit).

import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { PROTOCOL, PROTOCOL_HEADER } from '../../../worker/src/router.js';
import { startServer } from '../server.js';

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

test('a preview has the same Durable Object bindings as production (it inherits none)', async () => {
  const { readWranglerConfig } = await import('../server.js');
  const config = readWranglerConfig();
  assert.deepEqual(config.previews?.durable_objects?.bindings, config.durable_objects.bindings);
});
