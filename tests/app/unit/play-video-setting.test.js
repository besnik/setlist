// Show videos in play mode (product spec settings.md, "Play mode (T-095)"): the settings
// repository remembers it on the device, reads it as off when nothing valid is stored,
// keeps it in memory without storage and never hides an unexpected error.

import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';

// The repository keeps the choice in memory once set, so each test loads a fresh copy.
let loads = 0;
const freshRepository = () => import(`../../../app/src/data/settings-repository.js?playVideo=${loads++}`);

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

// Rules: off by default; the choice is stored and read back after a restart.
test('off by default, stored and read back after a restart', async () => {
  const first = await freshRepository();
  assert.equal(await first.getPlayVideo(), false);
  await first.setPlayVideo(true);
  assert.equal(globalThis.localStorage.items['setlist.playVideo'], 'true');
  assert.equal(await (await freshRepository()).getPlayVideo(), true);
  await first.setPlayVideo(false);
  assert.equal(await (await freshRepository()).getPlayVideo(), false);
});

// Rule: a stored text that is not valid reads as off.
test('a stored text that is not valid reads as off', async () => {
  for (const text of ['1', 'yes', 'TRUE', '']) {
    globalThis.localStorage.items['setlist.playVideo'] = text;
    assert.equal(await (await freshRepository()).getPlayVideo(), false, text);
  }
});

// Rule: without storage the setting still works while the app stays open.
test('without storage the choice is kept in memory and nothing throws', async () => {
  globalThis.localStorage = fakeStorage({ fail: true });
  const repository = await freshRepository();
  assert.equal(await repository.getPlayVideo(), false);
  await repository.setPlayVideo(true);
  assert.equal(await repository.getPlayVideo(), true);
});

// Golden principle 20: only refused storage is expected; any other error is a bug.
test('an unexpected storage error is not hidden', async () => {
  globalThis.localStorage = { getItem: () => { throw new TypeError('bug'); }, setItem: () => { throw new TypeError('bug'); } };
  const repository = await freshRepository();
  await assert.rejects(repository.getPlayVideo(), TypeError);
  await assert.rejects(repository.setPlayVideo(true), TypeError);
});
