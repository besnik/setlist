// Unit tests of the secrets of the live room (worker/src/token.js; T-205): a new secret
// each time, in its one form, and its SHA-256.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SECRET_PATTERN, randomSecret, sha256Hex } from '../../../worker/src/token.js';

test('a secret is 43 characters of base64url, new each time', () => {
  const secrets = new Set(Array.from({ length: 200 }, randomSecret));
  assert.equal(secrets.size, 200);
  for (const secret of secrets) assert.match(secret, SECRET_PATTERN);
});

test('the hash is SHA-256 as 64 hex digits', async () => {
  assert.equal(await sha256Hex('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
});
