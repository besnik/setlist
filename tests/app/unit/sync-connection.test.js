// The connection of the device to a cloud (product spec sync.md, "Disconnect", "Reset
// data"): data/sync/sync-connection.js says whether a cloud is connected at an address
// and forgets the connection and every connector's sign-in.

import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';

let loads = 0;
const fresh = async () => ({
  connection: await import(`../../../app/src/data/sync/sync-connection.js?connection=${loads}`),
  state: await import(`../../../app/src/data/sync/sync-state.js?connection=${loads++}`),
});

beforeEach(() => {
  const items = {};
  globalThis.localStorage = {
    getItem: (key) => items[key] ?? null,
    setItem: (key, value) => (items[key] = String(value)),
    removeItem: (key) => delete items[key],
  };
});
afterEach(() => {
  delete globalThis.localStorage;
});

const ORIGIN = 'https://setlist.example';
/** @param {string} id */
const connector = (id, signedOut) => ({ id, origins: [ORIGIN], signOut: async () => signedOut.push(id) });

test('a cloud is connected when its provider is saved and works at this address', async () => {
  const { connection, state } = await fresh();
  const connectors = [connector('drive', [])];
  assert.equal(await connection.isSyncConnected(ORIGIN, connectors), false);
  await state.saveConnection('drive', 'a@example.com');
  assert.equal(await connection.isSyncConnected(ORIGIN, connectors), true);
});

test('a saved provider that does not work at this address, or is unknown, is not connected', async () => {
  const { connection, state } = await fresh();
  await state.saveConnection('drive', '');
  assert.equal(await connection.isSyncConnected('https://preview.example', [connector('drive', [])]), false);
  assert.equal(await connection.isSyncConnected(ORIGIN, [connector('other', [])]), false);
});

test('forgetting the connection clears the state and signs out of every connector', async () => {
  const { connection, state } = await fresh();
  const signedOut = [];
  const connectors = [connector('drive', signedOut), connector('other', signedOut)];
  await state.saveConnection('drive', '');
  await connection.forgetSyncConnection(connectors);
  assert.equal(await connection.isSyncConnected(ORIGIN, connectors), false);
  assert.deepEqual(signedOut, ['drive', 'other']);
});
