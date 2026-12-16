// Full screen of play mode (product spec play-mode.md, Full screen; T-153) and of the Song
// view (songs.md, Song view, Full screen; T-157): the settings repository remembers each
// on the device under its own key, reads it as off when nothing valid is stored, keeps
// it in memory without storage and never hides an unexpected error; the two choices
// stay apart.

import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';

// The repository keeps the choice in memory once set, so each test loads a fresh copy.
let loads = 0;
const freshRepository = () => import(`../../../app/src/data/settings-repository.js?fullScreen=${loads++}`);

const CHOICES = [
  { name: 'play mode', key: 'setlist.playFullScreen', get: 'getPlayFullScreen', set: 'setPlayFullScreen' },
  { name: 'the Song view', key: 'setlist.songFullScreen', get: 'getSongFullScreen', set: 'setSongFullScreen' },
];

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

for (const { name, key, get, set } of CHOICES) {
  // Rules: off by default; the choice is stored and read back after a restart.
  test(`${name}: off by default, stored and read back after a restart`, async () => {
    const first = await freshRepository();
    assert.equal(await first[get](), false);
    await first[set](true);
    assert.equal(globalThis.localStorage.items[key], 'true');
    assert.equal(await (await freshRepository())[get](), true);
    await first[set](false);
    assert.equal(await (await freshRepository())[get](), false);
  });

  // Rule: a stored text that is not valid reads as off.
  test(`${name}: a stored text that is not valid reads as off`, async () => {
    for (const text of ['1', 'yes', 'TRUE', '']) {
      globalThis.localStorage.items[key] = text;
      assert.equal(await (await freshRepository())[get](), false, text);
    }
  });

  // Rule: without storage the choice still works while the app stays open.
  test(`${name}: without storage the choice is kept in memory and nothing throws`, async () => {
    globalThis.localStorage = fakeStorage({ fail: true });
    const repository = await freshRepository();
    assert.equal(await repository[get](), false);
    await repository[set](true);
    assert.equal(await repository[get](), true);
  });

  // Golden principle 20: only refused storage is expected; any other error is a bug.
  test(`${name}: an unexpected storage error is not hidden`, async () => {
    globalThis.localStorage = { getItem: () => { throw new TypeError('bug'); }, setItem: () => { throw new TypeError('bug'); } };
    const repository = await freshRepository();
    await assert.rejects(repository[get](), TypeError);
    await assert.rejects(repository[set](true), TypeError);
  });
}

// Rule (songs.md, Full screen; CEO, 2026-12-16): the Song view's choice is apart from play mode's.
test('turning full screen on in one does not change the other', async () => {
  const repository = await freshRepository();
  await repository.setSongFullScreen(true);
  assert.equal(await (await freshRepository()).getPlayFullScreen(), false);
  await repository.setSongFullScreen(false);
  await repository.setPlayFullScreen(true);
  assert.equal(await (await freshRepository()).getSongFullScreen(), false);
});
