// The sync state of the device (product spec sync.md, "Sync now", "Disconnect"):
// data/sync/sync-state.js keeps the connected provider, its account and the last sync
// in localStorage, read afresh each time and checked.

import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';

let loads = 0;
const freshState = () => import(`../../../app/src/data/sync/sync-state.js?state=${loads++}`);

function fakeStorage({ fail = false, items = {} } = {}) {
  const deny = () => {
    throw new DOMException('denied', 'SecurityError');
  };
  return {
    items,
    getItem: (key) => (fail ? deny() : (items[key] ?? null)),
    setItem: (key, value) => (fail ? deny() : (items[key] = String(value))),
    removeItem: (key) => (fail ? deny() : delete items[key]),
  };
}

beforeEach(() => {
  globalThis.localStorage = fakeStorage();
});
afterEach(() => {
  delete globalThis.localStorage;
});

const AT = '2026-12-14T18:04:00.000Z';

test('a connection and the last sync are stored, and forgotten', async () => {
  const state = await freshState();
  assert.deepEqual(await state.getSyncState(), state.NOT_CONNECTED);
  await state.saveLastSync(AT);
  assert.deepEqual(await state.getSyncState(), state.NOT_CONNECTED, 'no last sync without a connection');

  await state.saveConnection('fake', 'me@example.com');
  await state.saveLastSync(AT);
  const afterRestart = await freshState();
  assert.deepEqual(await afterRestart.getSyncState(), { provider: 'fake', account: 'me@example.com', lastSync: AT });

  await afterRestart.forgetSyncState();
  assert.deepEqual(await afterRestart.getSyncState(), state.NOT_CONNECTED);
  assert.equal(globalThis.localStorage.items['setlist.sync'], undefined);
});

// Another tab's sync counts at once: the state is read afresh each time.
test('the state is read afresh each time', async () => {
  const state = await freshState();
  globalThis.localStorage.items['setlist.sync'] = JSON.stringify({ provider: 'fake', account: 'a@b.c', lastSync: AT });
  assert.equal((await state.getSyncState()).lastSync, AT);
});

test('stored text that cannot be used means not connected', async () => {
  const { readSyncState, NOT_CONNECTED } = await freshState();
  for (const text of [null, '{broken', '[]', 'null', '{"provider":""}', '{"provider":3}']) assert.deepEqual(readSyncState(text), NOT_CONNECTED, String(text));
  assert.deepEqual(readSyncState('{"provider":"fake","account":7,"lastSync":"yesterday"}'), { provider: 'fake', account: '', lastSync: null });
});

test('without storage the state is kept in memory', async () => {
  globalThis.localStorage = fakeStorage({ fail: true });
  const state = await freshState();
  await state.saveConnection('fake', 'me@example.com');
  assert.equal((await state.getSyncState()).provider, 'fake');
  await state.forgetSyncState();
  assert.equal((await state.getSyncState()).provider, null);
});
