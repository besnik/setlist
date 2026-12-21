// Unit tests of the band access key (worker/src/band-key.js; T-204).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { KEY_ALPHABET, KEY_LENGTH, hashKey, normalizeKey } from '../../../worker/src/band-key.js';

test('a key is typed in any letter case, with or without dashes and spaces', () => {
  for (const text of ['K7QF-2MZD-9XPA', 'k7qf-2mzd-9xpa', 'K7QF2MZD9XPA', ' k7qf 2mzd 9xpa ', 'K7QF - 2MZD - 9XPA']) {
    assert.equal(normalizeKey(text), 'K7QF2MZD9XPA', text);
  }
});

test('anything else is no key', () => {
  for (const text of ['', 'K7QF-2MZD-9XP', 'K7QF-2MZD-9XPAB', 'K0QF-2MZD-9XPA', 'K1QF-2MZD-9XPA', 'KIQF-2MZD-9XPA', 'KLQF-2MZD-9XPA', 'KOQF-2MZD-9XPA', 'K7QF_2MZD_9XPA', 'K7QF-2MZD-9XPÁ', `${'-'.repeat(60)}K7QF2MZD9XPA`, null, undefined, 42, ['K7QF2MZD9XPA']]) {
    assert.equal(normalizeKey(text), null, String(text));
  }
});

test('the alphabet leaves out the characters that are easy to misread', () => {
  assert.equal(KEY_LENGTH, 12);
  assert.equal(new Set(KEY_ALPHABET).size, KEY_ALPHABET.length);
  for (const character of '01ILO') assert.ok(!KEY_ALPHABET.includes(character), character);
});

test('the hash is SHA-256 of the key in its one form, the same however it was typed', async () => {
  const expected = createHash('sha256').update('K7QF2MZD9XPA').digest('hex');
  assert.equal(await hashKey('K7QF-2MZD-9XPA'), expected);
  assert.equal(await hashKey('k7qf 2mzd 9xpa'), expected);
  assert.notEqual(await hashKey('K7QF-2MZD-9XPB'), expected);
  assert.equal(await hashKey('not a key'), null);
});
