// Unit tests of the server's limits and the one table of errors (worker/src/limits.js,
// router.js `error`; T-202).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ERRORS, LIMITS } from '../../../worker/src/limits.js';
import { error } from '../../../worker/src/router.js';

test('every limit is a positive whole number and the table cannot be changed', () => {
  for (const [name, value] of Object.entries(LIMITS)) {
    assert.ok(Number.isInteger(value) && value > 0, name);
  }
  assert.ok(Object.isFrozen(LIMITS));
  assert.ok(Object.isFrozen(ERRORS));
});

test('the limits hold the values of the spec', () => {
  assert.equal(LIMITS.songsPerSetlist, 50);
  assert.equal(LIMITS.uploadCompressedBytes, 131_072);
  assert.equal(LIMITS.uploadUnpackedBytes, 524_288);
  assert.equal(LIMITS.liveRoomsPerKey, 3);
  assert.equal(LIMITS.roomsPerKeyPerDay, 10);
  assert.equal(LIMITS.liveRoomsTotal, 200);
  assert.equal(LIMITS.roomsPerDayTotal, 1000);
  assert.equal(LIMITS.statsDays, 800);
  assert.equal(LIMITS.pinTriesPerAddressPerMinute, 5);
  assert.equal(LIMITS.roomsPerAddressPerMinute, 5);
  assert.equal(LIMITS.failedKeyChecksPerAddressPerHour, 10);
  assert.equal(LIMITS.membersPerRoom, 12);
  assert.equal(LIMITS.waitingRequestsPerRoom, 10);
  assert.equal(LIMITS.silentSocketsPerRoom, 10);
  assert.equal(LIMITS.socketsPerPerson, 3);
  assert.equal(LIMITS.messageBytes, 1024);
  assert.equal(LIMITS.messagesPerMember, 20);
  assert.equal(LIMITS.messagesWindowSeconds, 10);
  assert.equal(LIMITS.roomLifetimeHours, 24);
  assert.equal(LIMITS.lobbyCheckMinutes, 60);
});

test('every error code has an error HTTP status', () => {
  for (const [code, status] of Object.entries(ERRORS)) {
    assert.ok(Number.isInteger(status) && status >= 400 && status < 600, code);
  }
});

test('an error answer has the one format, with the status of its code', async () => {
  for (const [code, status] of Object.entries(ERRORS)) {
    const response = error(code);
    assert.equal(response.status, status, code);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.deepEqual(await response.json(), { error: { code } }, code);
  }
});

test('an error answer can take another status and more headers', () => {
  const response = error('unavailable', { status: 400, headers: { 'retry-after': '60' } });
  assert.equal(response.status, 400);
  assert.equal(response.headers.get('retry-after'), '60');
});

test('a code that is not in the table is a bug', () => {
  assert.throws(() => error('made-up'), /Unknown error code/);
  assert.throws(() => error('toString'), /Unknown error code/);
});
