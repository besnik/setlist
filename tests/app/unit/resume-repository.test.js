// The place where a setlist was left in play mode, in the settings repository (product
// spec play-mode.md, "Continue"): stored on the device, read afresh each time, not older
// than 12 hours, never an error when storage is not allowed, and forgotten by Reset data
// (settings.md).

import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';

let loads = 0;
const freshRepository = () => import(`../../../app/src/data/settings-repository.js?resume=${loads++}`);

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

const realNow = Date.now;
let now;
beforeEach(() => {
  globalThis.localStorage = fakeStorage();
  now = Date.parse('2026-12-01T20:00:00.000Z');
  Date.now = () => now;
});
afterEach(() => {
  delete globalThis.localStorage;
  Date.now = realNow;
});

// Rules: the place is stored per setlist, survives a restart, and setting it again
// replaces it.
test('a place is stored per setlist and read back', async () => {
  const first = await freshRepository();
  assert.equal(await first.getResume('a'), null);
  await first.setResume('a', 's1');
  await first.setResume('b', 's9');
  await first.setResume('a', 's2');
  const afterRestart = await freshRepository();
  assert.equal((await afterRestart.getResume('a'))?.songId, 's2');
  assert.equal((await afterRestart.getResume('b'))?.songId, 's9');
});

// Rule: a place is forgotten 12 hours after the last move; a later move starts the 12
// hours again, and expired places leave the stored text on the next write.
test('a place expires after 12 hours', async () => {
  const repository = await freshRepository();
  await repository.setResume('a', 's1');
  now += 12 * 60 * 60 * 1000 - 1;
  assert.equal((await repository.getResume('a'))?.songId, 's1');
  now += 1;
  assert.equal(await repository.getResume('a'), null);

  await repository.setResume('b', 's2');
  assert.deepEqual(JSON.parse(globalThis.localStorage.items['setlist.resume']).map((p) => p.setlistId), ['b']);
});

// Stored text that is not valid gives no place, and is replaced by the next write.
test('damaged stored text gives no place', async () => {
  globalThis.localStorage = fakeStorage({ items: { 'setlist.resume': '{"not":"a list"}' } });
  const repository = await freshRepository();
  assert.equal(await repository.getResume('a'), null);
  await repository.setResume('a', 's1');
  assert.equal((await repository.getResume('a'))?.songId, 's1');
});

// Rule: without storage the place is kept in memory while the app is open, and nothing
// throws.
test('without storage the place is kept in memory', async () => {
  globalThis.localStorage = fakeStorage({ fail: true });
  const repository = await freshRepository();
  assert.equal(await repository.getResume('a'), null);
  await repository.setResume('a', 's1');
  assert.equal((await repository.getResume('a'))?.songId, 's1');

  delete globalThis.localStorage; // no storage at all
  const other = await freshRepository();
  assert.equal(await other.getResume('a'), null);
  await other.setResume('a', 's1');
  assert.equal((await other.getResume('a'))?.songId, 's1');
});

// Rule: a browser that blocks site data throws when `localStorage` itself is read; the
// place is still kept in memory.
test('a blocked localStorage is kept in memory', async () => {
  delete globalThis.localStorage;
  Object.defineProperty(globalThis, 'localStorage', {
    get() { throw new DOMException('blocked', 'SecurityError'); },
    configurable: true,
  });
  try {
    const repository = await freshRepository();
    assert.equal(await repository.getResume('a'), null);
    await repository.setResume('a', 's1');
    assert.equal((await repository.getResume('a'))?.songId, 's1');
  } finally {
    delete globalThis.localStorage;
  }
});

// Golden principle 20: only refused storage is expected; any other error is a bug.
test('an unexpected storage error is not hidden', async () => {
  globalThis.localStorage = { getItem: () => { throw new TypeError('bug'); }, setItem: () => { throw new TypeError('bug'); } };
  const repository = await freshRepository();
  await assert.rejects(repository.getResume('a'), TypeError);
  await assert.rejects(repository.setResume('a', 's1'), TypeError);
});

// Rule (settings.md, Reset data): the reset forgets every remembered place, in storage
// and in memory, and leaves the font size alone.
test('forgetResumes forgets every place and keeps the font size', async () => {
  globalThis.localStorage.items['setlist.fontSize'] = '24';
  const repository = await freshRepository();
  await repository.setResume('a', 's1');
  await repository.setResume('b', 's2');
  await repository.forgetResumes();
  assert.equal(await repository.getResume('a'), null);
  assert.equal(await repository.getResume('b'), null);
  assert.equal(globalThis.localStorage.items['setlist.resume'], undefined);
  assert.equal(globalThis.localStorage.items['setlist.fontSize'], '24');
  assert.equal(await (await freshRepository()).getResume('a'), null);
});

// Rule: places kept in memory (storage refused while play mode remembered them) are
// forgotten too; forgetting never throws when storage is refused.
test('forgetResumes forgets places kept in memory and never throws', async () => {
  const repository = await freshRepository();
  globalThis.localStorage = fakeStorage({ fail: true });
  await repository.setResume('a', 's1');
  assert.equal((await repository.getResume('a'))?.songId, 's1');
  await repository.forgetResumes();
  assert.equal(await repository.getResume('a'), null);
});

// Rule: storage that refuses only the removal still leaves no place visible in this run,
// and a later place is remembered again once storage works.
test('a refused removal hides the stored places for this run', async () => {
  const items = { 'setlist.resume': JSON.stringify([{ setlistId: 'a', songId: 's1', at: Date.now() }]) };
  const storage = fakeStorage({ items });
  storage.removeItem = () => { throw new DOMException('denied', 'SecurityError'); };
  globalThis.localStorage = storage;
  const repository = await freshRepository();
  assert.equal((await repository.getResume('a'))?.songId, 's1');
  await repository.forgetResumes();
  assert.equal(await repository.getResume('a'), null);
  await repository.setResume('b', 's2');
  assert.equal((await repository.getResume('b'))?.songId, 's2');
  assert.equal(await repository.getResume('a'), null);
});

// Rule (sync.md, "Merge"): given a sync deletes a setlist, its place is forgotten;
// the places of other setlists stay.
test('forgetResumesOf forgets only the places of these setlists', async () => {
  const repository = await freshRepository();
  await repository.setResume('a', 's1');
  await repository.setResume('b', 's2');
  await repository.forgetResumesOf(['a', 'gone']);
  assert.equal(await repository.getResume('a'), null);
  assert.equal((await repository.getResume('b'))?.songId, 's2');
});
