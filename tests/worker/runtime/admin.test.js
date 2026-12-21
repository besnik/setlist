// The admin area in Cloudflare's own runtime (worker/src/admin.js; T-212): the Rate
// Limiting binding and the secret as the Worker gets them from wrangler.jsonc. The
// area's rules in detail are tested without the runtime (tests/worker/unit/admin.test.js).

import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { MIN_TOKEN_LENGTH } from '../../../worker/src/admin.js';
import { LIMITS } from '../../../worker/src/limits.js';
import { readWranglerConfig, startServer } from '../server.js';

const TOKEN = 'T'.repeat(MIN_TOKEN_LENGTH);

let server;
before(async () => { server = await startServer({ secrets: { ADMIN_TOKEN: TOKEN } }); });
after(() => server?.dispose());

const check = (authorization, address = '198.51.100.9') => server.fetch('/api/admin/check', {
  headers: { authorization, 'cf-connecting-ip': address },
});

test('the area answers the right token and refuses a wrong one', async () => {
  assert.equal((await check(`Bearer ${TOKEN}`)).status, 200);
  const response = await check('Bearer wrong', '198.51.100.10');
  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), { error: { code: 'unauthorized' } });
});

test('one address gets the limit of wrangler.jsonc a minute, wrong tokens included', async () => {
  const address = '198.51.100.20';
  for (let call = 0; call < LIMITS.adminCallsPerAddressPerMinute; call += 1) {
    assert.equal((await check(call % 2 ? 'Bearer wrong' : `Bearer ${TOKEN}`, address)).status, call % 2 ? 401 : 200, `call ${call + 1}`);
  }
  const refused = await check(`Bearer ${TOKEN}`, address);
  assert.equal(refused.status, 429);
  assert.deepEqual(await refused.json(), { error: { code: 'too-many-tries' } });
  assert.equal((await check(`Bearer ${TOKEN}`, '198.51.100.21')).status, 200, 'another address is not limited');
});

test('the rate limit of wrangler.jsonc is the one of limits.js, and a preview has it too', () => {
  const config = readWranglerConfig();
  const [limit] = config.ratelimits;
  assert.equal(config.ratelimits.length, 1);
  assert.equal(limit.name, 'ADMIN_LIMIT');
  assert.deepEqual(limit.simple, { limit: LIMITS.adminCallsPerAddressPerMinute, period: 60 });
  const [preview] = config.previews.ratelimits;
  assert.deepEqual({ ...preview, namespace_id: undefined }, { ...limit, namespace_id: undefined });
  assert.notEqual(preview.namespace_id, limit.namespace_id, 'a preview counts apart from production');
});

test('without the secret the area is closed in the runtime too', async () => {
  const closed = await startServer();
  try {
    const response = await closed.fetch('/api/admin/check', { headers: { authorization: 'Bearer ' } });
    assert.equal(response.status, 401);
  } finally {
    await closed.dispose();
  }
});
