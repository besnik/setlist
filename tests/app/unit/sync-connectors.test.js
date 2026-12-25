// The sync connector contract and the registry (product spec sync.md; M104,
// "Providers are replaceable"): data/sync/connectors.js.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONNECTORS, SYNC_ERROR_CODES, findConnector, syncError, syncErrorCode, worksAt } from '../../../app/src/data/sync/connectors.js';

const fake = { id: 'fake', name: 'Fake Cloud', origins: ['https://app.example', 'http://localhost:8080'] };

// Every provider of the registry implements the whole contract, under a unique id.
test('every registered connector has the contract', () => {
  const methods = ['signIn', 'finishSignIn', 'hasToken', 'account', 'signOut', 'read', 'write'];
  for (const connector of CONNECTORS) {
    assert.equal(typeof connector.id, 'string');
    assert.equal(typeof connector.name, 'string');
    assert.ok(connector.origins.length > 0, `${connector.id}: no origin`);
    assert.equal(typeof connector.accessPage.account, 'string');
    assert.match(connector.accessPage.url, /^https:\/\//, `${connector.id}: the access page is not https`);
    for (const method of methods) assert.equal(typeof connector[method], 'function', `${connector.id}: ${method}`);
  }
  assert.equal(new Set(CONNECTORS.map((connector) => connector.id)).size, CONNECTORS.length);
});

test('a connector is found by its id, an unknown id gives null', () => {
  assert.equal(findConnector('fake', [fake]), fake);
  assert.equal(findConnector('gone', [fake]), null);
  assert.equal(findConnector(null, [fake]), null);
});

// Rule: sync is offered only at the addresses the provider's sign-in is registered
// for (not on previews).
test('a connector works only at its registered addresses', () => {
  assert.equal(worksAt(fake, 'https://app.example'), true);
  assert.equal(worksAt(fake, 'http://localhost:8080'), true);
  assert.equal(worksAt(fake, 'https://pr-12-app.example'), false);
});

test('a connector error carries its code; other errors have none', () => {
  for (const code of SYNC_ERROR_CODES) {
    const error = syncError(code, 'details', { cause: 'why' });
    assert.equal(error.name, 'SyncError');
    assert.equal(error.cause, 'why');
    assert.equal(syncErrorCode(error), code);
  }
  assert.throws(() => syncError(/** @type {any} */ ('nope'), 'details'), TypeError);
  assert.equal(syncErrorCode(new Error('other')), null);
  assert.equal(syncErrorCode(Object.assign(new Error('x'), { name: 'SyncError', code: 'nope' })), null);
  assert.equal(syncErrorCode(undefined), null);
});
