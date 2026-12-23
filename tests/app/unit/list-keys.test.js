// Which row of a list the keys mark (product spec keyboard-and-pedal.md, "Choosing in a
// list"; T-235). The focus, the scrolling and Enter need a browser: gig-with-keys.spec.js.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rowToMark } from '../../../app/src/ui/list-keys.js';

// Rule: Next marks the row below, Previous the one above; nothing wraps around.
test('the mark moves row by row and stops at the ends', () => {
  const at = (marked, step) => rowToMark({ count: 3, marked, start: 0 }, step);
  assert.equal(at(0, 1), 1);
  assert.equal(at(2, -1), 1);
  assert.equal(at(2, 1), 2);
  assert.equal(at(0, -1), 0);
});

// Rule: given no row is marked, the first Next or Previous marks the start row and does not
// move past it; a start row that is gone gives way to the first one.
test('without a mark the start row is marked', () => {
  for (const step of [-1, 0, 1]) {
    assert.equal(rowToMark({ count: 3, marked: -1, start: 1 }, step), 1);
    assert.equal(rowToMark({ count: 3, marked: -1, start: -1 }, step), 0);
  }
});

test('an empty list has no row to mark', () => {
  for (const step of [-1, 0, 1]) assert.equal(rowToMark({ count: 0, marked: -1, start: -1 }, step), -1);
});
