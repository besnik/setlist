// Accent colour setting (product spec settings.md, "Accent colour (M201)"): the ten
// values and their check (domain/accent.js), and the settings repository that remembers
// the choice on the device, reads Orange when nothing valid is stored, keeps it in memory
// without storage and never hides an unexpected error; the first-picture script reads the
// same key and knows the same values.

import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ACCENTS, DEFAULT_ACCENT, isAccent } from '../../../app/src/domain/accent.js';

// The repository keeps the choice in memory once set, so each test loads a fresh copy.
let loads = 0;
const freshRepository = () => import(`../../../app/src/data/settings-repository.js?accent=${loads++}`);

function fakeStorage({ fail = false, items = {} } = {}) {
  const deny = () => {
    throw new DOMException('denied', 'SecurityError');
  };
  return {
    items,
    getItem: (key) => (fail ? deny() : (items[key] ?? null)),
    setItem: (key, value) => (fail ? deny() : (items[key] = String(value))),
  };
}

beforeEach(() => {
  globalThis.localStorage = fakeStorage();
});
afterEach(() => {
  delete globalThis.localStorage;
});

// Rule: ten values in this order, six of one colour then four pairs; Orange first and the default.
test('ten values, Orange first and the default', () => {
  assert.deepEqual(ACCENTS, ['orange', 'blue', 'teal', 'violet', 'pink', 'graphite', 'ocean', 'forest', 'sunset', 'berry']);
  assert.equal(DEFAULT_ACCENT, 'orange');
  for (const value of ACCENTS) assert.equal(isAccent(value), true, value);
  for (const value of ['Orange', 'green', 'red', '', null, undefined, 1]) assert.equal(isAccent(value), false, String(value));
});

// Rules: Orange by default; the choice is stored under the key theme-start.js reads.
test('Orange by default, stored and read back after a restart', async () => {
  const first = await freshRepository();
  assert.equal(await first.getAccent(), 'orange');
  await first.setAccent('ocean');
  assert.equal(globalThis.localStorage.items['setlist.accent'], 'ocean');
  assert.equal(await (await freshRepository()).getAccent(), 'ocean');
  await first.setAccent('orange');
  assert.equal(await (await freshRepository()).getAccent(), 'orange');
});

// The first picture reads the same key and sets data-accent for the same values but the default.
test('the start script reads the key the repository writes and knows the same colours', () => {
  const script = readFileSync(new URL('../../../app/theme-start.js', import.meta.url), 'utf8');
  assert.match(script, /getItem\('setlist\.accent'\)/);
  const list = /const ACCENTS = \[([^\]]*)\]/.exec(script)?.[1];
  assert.ok(list, 'theme-start.js lists the accent colours');
  const values = [...list.matchAll(/'([a-z]+)'/g)].map((match) => match[1]);
  assert.deepEqual(values, ACCENTS.filter((accent) => accent !== DEFAULT_ACCENT));
});

// Rule: a stored value that is not one of the colours reads as Orange.
test('a stored value that is not valid reads as Orange', async () => {
  for (const text of ['Blue', 'green', '', '"ocean"']) {
    globalThis.localStorage.items['setlist.accent'] = text;
    assert.equal(await (await freshRepository()).getAccent(), 'orange', text);
  }
});

// Rule: without storage the choice still works while the app stays open.
test('without storage the choice is kept in memory and nothing throws', async () => {
  globalThis.localStorage = fakeStorage({ fail: true });
  const repository = await freshRepository();
  assert.equal(await repository.getAccent(), 'orange');
  await repository.setAccent('berry');
  assert.equal(await repository.getAccent(), 'berry');
});

// Golden principle 20: only refused storage is expected; any other error is a bug.
test('an unexpected storage error is not hidden', async () => {
  globalThis.localStorage = { getItem: () => { throw new TypeError('bug'); }, setItem: () => { throw new TypeError('bug'); } };
  const repository = await freshRepository();
  await assert.rejects(repository.getAccent(), TypeError);
  await assert.rejects(repository.setAccent('blue'), TypeError);
});

// Rule: Reset data does not change the accent colour (it forgets only the resume places and the backup state).
test('what Reset data forgets leaves the accent colour', async () => {
  globalThis.localStorage.removeItem = (key) => delete globalThis.localStorage.items[key];
  const repository = await freshRepository();
  await repository.setAccent('forest');
  await repository.forgetResumes();
  await repository.forgetBackupState();
  assert.equal(await repository.getAccent(), 'forest');
  assert.equal(globalThis.localStorage.items['setlist.accent'], 'forest');
});
