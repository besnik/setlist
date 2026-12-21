// Unit tests of the PIN of a live room (worker/src/pin.js; T-203).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PIN_PATTERN, randomPin } from '../../../worker/src/pin.js';

test('a PIN is 4 digits without a leading zero', () => {
  for (const pin of ['1000', '4821', '9999']) assert.match(pin, PIN_PATTERN);
  for (const pin of ['0999', '999', '10000', '12a4', ' 4821', '4821\n']) assert.doesNotMatch(pin, PIN_PATTERN);
});

test('random PINs are valid and spread over the whole range', () => {
  const pins = Array.from({ length: 5000 }, randomPin);
  for (const pin of pins) assert.match(pin, PIN_PATTERN);
  assert.ok(new Set(pins).size > 3500);
  assert.ok(pins.some((pin) => pin < '2000') && pins.some((pin) => pin >= '9000'));
});
