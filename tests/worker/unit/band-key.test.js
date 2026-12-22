// Unit tests of the band access key (worker/src/band-key.js; T-204, T-213).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { KEY_ALPHABET, KEY_LENGTH, LABEL_PATTERN, hashKey, normalizeKey, randomKey } from '../../../worker/src/band-key.js';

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

test('a new key is three groups of four characters of the alphabet, in its one form already', () => {
  for (let index = 0; index < 200; index += 1) {
    const key = randomKey();
    assert.match(key, new RegExp(`^[${KEY_ALPHABET}]{4}-[${KEY_ALPHABET}]{4}-[${KEY_ALPHABET}]{4}$`));
    assert.equal(normalizeKey(key), key.replaceAll('-', ''));
  }
});

test('new keys differ and use every character of the alphabet', () => {
  const keys = Array.from({ length: 500 }, randomKey);
  assert.equal(new Set(keys).size, keys.length);
  const seen = new Set(keys.join('').replaceAll('-', ''));
  assert.equal(seen.size, KEY_ALPHABET.length);
});

test('a label is K- and three to six digits, never the label of refusals without a key', () => {
  for (const label of ['K-001', 'K-008', 'K-123456']) assert.match(label, LABEL_PATTERN);
  for (const label of ['-', 'K-01', 'K-1234567', 'k-001', 'K-00A', 'K-001/x', ' K-001']) assert.doesNotMatch(label, LABEL_PATTERN);
});
