// Unit tests of the tries of each address (worker/src/address-tries.js; T-210).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AddressTries, TRIES } from '../../../worker/src/address-tries.js';
import { LIMITS } from '../../../worker/src/limits.js';

const NOW = Date.UTC(2026, 11, 21, 18);

test('each kind has the limit and the window of the spec', () => {
  assert.deepEqual(TRIES.create, { limit: LIMITS.roomsPerAddressPerMinute, window: 60_000 });
  assert.deepEqual(TRIES.key, { limit: LIMITS.failedKeyChecksPerAddressPerHour, window: 3_600_000 });
  assert.deepEqual(TRIES.pin, { limit: LIMITS.pinTriesPerAddressPerMinute, window: 60_000 });
});

test('an address is over its limit after its tries in the window, and free again after it', () => {
  const tries = new AddressTries();
  for (let i = 0; i < TRIES.pin.limit; i += 1) {
    assert.equal(tries.over('pin', 'a', NOW + i), false);
    tries.count('pin', 'a', NOW + i);
  }
  assert.equal(tries.over('pin', 'a', NOW + 10), true);
  assert.equal(tries.over('pin', 'a', NOW + TRIES.pin.window - 1), true);
  assert.equal(tries.over('pin', 'a', NOW + TRIES.pin.window), false);
});

test('addresses and kinds are counted apart', () => {
  const tries = new AddressTries();
  for (let i = 0; i < TRIES.pin.limit; i += 1) tries.count('pin', 'a', NOW);
  assert.equal(tries.over('pin', 'a', NOW), true);
  assert.equal(tries.over('pin', 'b', NOW), false);
  assert.equal(tries.over('create', 'a', NOW), false);
});

test('windows that have passed are dropped, so memory does not grow without end', () => {
  const tries = new AddressTries();
  for (let i = 0; i < 1500; i += 1) tries.count('pin', `old-${i}`, NOW);
  const later = NOW + TRIES.pin.window + 60_000;
  tries.count('pin', 'new', later);
  assert.equal(tries.size, 1);
});
