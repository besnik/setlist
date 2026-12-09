// Chord notation setting (product spec settings.md, "Chord notation (M010)"): the three
// values and their check (domain/chord-notation.js), and the settings repository that
// remembers the choice on the device, reads As written when nothing valid is stored,
// keeps it in memory without storage and never hides an unexpected error.

import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { CHORD_NOTATIONS, DEFAULT_CHORD_NOTATION, isChordNotation } from '../../../app/src/domain/chord-notation.js';

// The repository keeps the choice in memory once set, so each test loads a fresh copy.
let loads = 0;
const freshRepository = () => import(`../../../app/src/data/settings-repository.js?chordNotation=${loads++}`);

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

// Rule: three values in this order; As written is the default.
test('three values, As written first and the default', () => {
  assert.deepEqual(CHORD_NOTATIONS, ['as-written', 'international', 'german']);
  assert.equal(DEFAULT_CHORD_NOTATION, 'as-written');
  for (const value of CHORD_NOTATIONS) assert.equal(isChordNotation(value), true, value);
  for (const value of ['unknown', 'German', 'as written', '', null, undefined, 1]) {
    assert.equal(isChordNotation(value), false, String(value));
  }
});

// Rules: As written by default; the choice is stored and read back after a restart.
test('As written by default, stored and read back after a restart', async () => {
  const first = await freshRepository();
  assert.equal(await first.getChordNotation(), 'as-written');
  await first.setChordNotation('german');
  assert.equal(globalThis.localStorage.items['setlist.chordNotation'], 'german');
  assert.equal(await (await freshRepository()).getChordNotation(), 'german');
  await first.setChordNotation('international');
  assert.equal(await (await freshRepository()).getChordNotation(), 'international');
});

// Rule: a stored value that is not one of the three reads as As written.
test('a stored value that is not valid reads as As written', async () => {
  for (const text of ['unknown', 'German', 'H', '', '"german"']) {
    globalThis.localStorage.items['setlist.chordNotation'] = text;
    assert.equal(await (await freshRepository()).getChordNotation(), 'as-written', text);
  }
});

// Rule: without storage the choice still works while the app stays open.
test('without storage the choice is kept in memory and nothing throws', async () => {
  globalThis.localStorage = fakeStorage({ fail: true });
  const repository = await freshRepository();
  assert.equal(await repository.getChordNotation(), 'as-written');
  await repository.setChordNotation('german');
  assert.equal(await repository.getChordNotation(), 'german');
});

// Golden principle 20: only refused storage is expected; any other error is a bug.
test('an unexpected storage error is not hidden', async () => {
  globalThis.localStorage = { getItem: () => { throw new TypeError('bug'); }, setItem: () => { throw new TypeError('bug'); } };
  const repository = await freshRepository();
  await assert.rejects(repository.getChordNotation(), TypeError);
  await assert.rejects(repository.setChordNotation('german'), TypeError);
});

// The one keyed helper (M009 architecture check): each preference keeps its own key and
// its own value in memory; setting one changes no other.
test('each preference keeps its own key and value', async () => {
  const repository = await freshRepository();
  await repository.setChordNotation('international');
  await repository.setFontSize(20);
  await repository.setColumns('columns');
  await repository.setPlayVideo(true);
  assert.deepEqual(globalThis.localStorage.items, {
    'setlist.chordNotation': 'international',
    'setlist.fontSize': '20',
    'setlist.columns': 'columns',
    'setlist.playVideo': 'true',
  });
  assert.equal(await repository.getChordNotation(), 'international');
  assert.equal(await repository.getFontSize(), 20);
  assert.equal(await repository.getColumns(), 'columns');
  assert.equal(await repository.getPlayVideo(), true);
});
