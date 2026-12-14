// The time of a change (product spec sync.md, "Merge"; domain/change-time.js): a new
// time is the device's clock, or 1 ms after the latest stored time when the clock is
// not later; missing and damaged times are left out.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { changeTime } from '../../../app/src/domain/change-time.js';

const NOW = '2026-12-14T10:00:00.000Z';

// Rule: with the clock ahead of every stored time, the change time is the clock.
test('the clock when it is later', () => {
  assert.equal(changeTime(NOW), NOW);
  assert.equal(changeTime(NOW, '2026-12-14T09:59:59.999Z', '2000-01-01T00:00:00.000Z'), NOW);
});

// Rule: a new change time is always later than the stored one, at least 1 ms, even
// when the device's clock is behind — also later than a deletion mark.
test('1 ms after the latest stored time when the clock is not later', () => {
  assert.equal(changeTime(NOW, NOW), '2026-12-14T10:00:00.001Z');
  assert.equal(changeTime(NOW, '2026-12-20T08:00:00.000Z'), '2026-12-20T08:00:00.001Z');
  assert.equal(changeTime(NOW, '2026-12-15T00:00:00.000Z', '2026-12-20T08:00:00.000Z'), '2026-12-20T08:00:00.001Z');
});

// Rule: a missing time (a new record, no deletion mark) or one that is not a date (a
// damaged record) does not count.
test('missing and damaged times are left out', () => {
  assert.equal(changeTime(NOW, undefined, 'yesterday', '', null, 42), NOW);
});

test('a clock that is not a date is a bug', () => {
  assert.throws(() => changeTime('not a date'), TypeError);
});
