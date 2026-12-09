// Columns on a wide screen (product spec songs.md, "Song view (M003)", Columns on a wide
// screen): the choice and its check, the toggle, how many columns fit, and the settings
// repository that remembers the choice, validates what it reads and never throws
// without storage.

import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { COLUMN_GAP, DEFAULT_COLUMNS, columnCount, isColumnsChoice, toggledColumns } from '../../../app/src/domain/columns.js';

// Rule: one column or columns; the default is one column.
test('the choice is one column or columns, one column by default', () => {
  assert.equal(DEFAULT_COLUMNS, 'one');
  assert.equal(isColumnsChoice('one'), true);
  assert.equal(isColumnsChoice('columns'), true);
  for (const value of ['', 'two', '2', null, undefined, 2]) assert.equal(isColumnsChoice(value), false, String(value));
});

// Rule: the button is a toggle.
test('a tap switches to the other choice', () => {
  assert.equal(toggledColumns('one'), 'columns');
  assert.equal(toggledColumns('columns'), 'one');
});

// Rule (Number of columns): as many columns as wide as the longest line as fit, with
// the 48 px gaps between them.
test('as many columns as fit side by side, with the gaps', () => {
  assert.equal(COLUMN_GAP, 48);
  assert.equal(columnCount({ available: 1232, lineWidth: 458, blocks: 10 }), 2);
  assert.equal(columnCount({ available: 1232, lineWidth: 360, blocks: 10 }), 3);
  // exactly 3 × 300 + 2 × 48 = 996: three fit; one px less: two
  assert.equal(columnCount({ available: 996, lineWidth: 300, blocks: 10 }), 3);
  assert.equal(columnCount({ available: 995, lineWidth: 300, blocks: 10 }), 2);
});

// Rule: never more columns than the song has blocks; never fewer than one.
test('never more columns than blocks, at least one', () => {
  assert.equal(columnCount({ available: 1872, lineWidth: 200, blocks: 2 }), 2);
  assert.equal(columnCount({ available: 1872, lineWidth: 200, blocks: 1 }), 1);
  assert.equal(columnCount({ available: 600, lineWidth: 900, blocks: 8 }), 1);
  assert.equal(columnCount({ available: 600, lineWidth: 0, blocks: 8 }), 1);
  assert.equal(columnCount({ available: 0, lineWidth: 100, blocks: 8 }), 1);
});

// The repository keeps the choice in memory once set, so each test loads a fresh copy.
let loads = 0;
const freshRepository = () => import(`../../../app/src/data/settings-repository.js?columns=${loads++}`);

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

// Rule: the choice is remembered on the device across restarts.
test('the choice is stored and read back after a restart', async () => {
  const first = await freshRepository();
  assert.equal(await first.getColumns(), 'one');
  await first.setColumns('columns');
  assert.equal(globalThis.localStorage.items['setlist.columns'], 'columns');
  assert.equal(await (await freshRepository()).getColumns(), 'columns');
});

// Rule: a stored choice that is not valid gives one column.
test('a stored choice that is not valid gives one column', async () => {
  globalThis.localStorage.items['setlist.columns'] = 'three';
  assert.equal(await (await freshRepository()).getColumns(), 'one');
});

// Rule: without storage the button still works while the app stays open.
test('without storage the choice is kept in memory and nothing throws', async () => {
  globalThis.localStorage = fakeStorage({ fail: true });
  const repository = await freshRepository();
  assert.equal(await repository.getColumns(), 'one');
  await repository.setColumns('columns');
  assert.equal(await repository.getColumns(), 'columns');
});

// Golden principle 20: only refused storage is expected; any other error is a bug.
test('an unexpected storage error is not hidden', async () => {
  globalThis.localStorage = { getItem: () => { throw new TypeError('bug'); }, setItem: () => { throw new TypeError('bug'); } };
  const repository = await freshRepository();
  await assert.rejects(repository.getColumns(), TypeError);
  await assert.rejects(repository.setColumns('columns'), TypeError);
});

// Rule: a block is a ChordPro section or a group of lines between empty lines; empty
// lines go with the block before them.
test('lines are grouped into blocks', async () => {
  const { groupBlocks } = await import('../../../app/src/domain/columns.js');
  const plain = { isEmpty: (line) => line.trim() === '' };
  assert.deepEqual(groupBlocks([], plain), []);
  assert.deepEqual(groupBlocks(['a', 'b'], plain), [['a', 'b']]);
  assert.deepEqual(groupBlocks(['a', 'b', '', 'c', '  ', '', 'd'], plain), [['a', 'b', ''], ['c', '  ', ''], ['d']]);
  assert.deepEqual(groupBlocks(['', '', 'a', '', 'b'], plain), [['', '', 'a', ''], ['b']]);
  assert.deepEqual(groupBlocks(['', ''], plain), [['', '']]);
  // ChordPro: S = a section stands alone, even without empty lines around it
  const chordpro = { isEmpty: (item) => item === '', standsAlone: (item) => item.startsWith('S') };
  assert.deepEqual(groupBlocks(['c1', 'S1', 'S2', '', 'x', 'y', 'S3', '', '', 'z'], chordpro), [['c1'], ['S1'], ['S2', ''], ['x', 'y'], ['S3', '', ''], ['z']]);
  assert.deepEqual(groupBlocks(['', 'S1'], chordpro), [['', 'S1']]);
});
