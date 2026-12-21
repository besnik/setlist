// Unit tests of the caller's address for the per-address limits (worker/src/address.js; T-210).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ADDRESS_HEADER, UNKNOWN_ADDRESS, addressOf } from '../../../worker/src/address.js';

const from = (value) => addressOf(new Request('https://setlist.example/api/room/create', value === undefined ? {} : { headers: { [ADDRESS_HEADER]: value } }));

test('an IPv4 address counts as it is', () => {
  assert.equal(from('203.0.113.7'), '203.0.113.7');
  assert.equal(from(' 203.0.113.7 '), '203.0.113.7');
});

test('an IPv6 address counts by its first 64 bits, however it is written', () => {
  assert.equal(from('2001:db8:85a3:12::8a2e:370:7334'), '2001:db8:85a3:12');
  assert.equal(from('2001:0DB8:85A3:0012:0000:8a2e:0370:7334'), '2001:db8:85a3:12');
  assert.equal(from('2001:db8::1'), '2001:db8:0:0');
  assert.equal(from('2001:db8::2'), from('2001:db8:0:0:ffff::9'));
  assert.equal(from('::1'), '0:0:0:0');
  assert.equal(from('::ffff:203.0.113.7'), '203.0.113.7');
});

test('no header or no address is one shared address', () => {
  assert.equal(from(undefined), UNKNOWN_ADDRESS);
  assert.equal(from(''), UNKNOWN_ADDRESS);
  assert.equal(from('not an address'), UNKNOWN_ADDRESS);
  assert.equal(from('999.1.1.1'), UNKNOWN_ADDRESS);
  assert.equal(from('2001:db8::1::2'), UNKNOWN_ADDRESS);
  assert.equal(from('1:2:3:4:5:6:7'), UNKNOWN_ADDRESS);
  assert.equal(from('1:2:3:4:5:6:7:8:9'), UNKNOWN_ADDRESS);
  assert.equal(from('2001:db8::zz'), UNKNOWN_ADDRESS);
});
