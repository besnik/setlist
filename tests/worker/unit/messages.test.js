// Unit tests of the WebSocket messages of a room (worker/src/messages.js; T-207): what a
// client may send, the nickname's rules and the one form of an error message.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LIMITS } from '../../../worker/src/limits.js';
import { LEADER_NAME, PING, PONG, errorMessage, nicknameKey, readMessage, readNickname, tooBig } from '../../../worker/src/messages.js';

test('a message is a JSON object with a text type; anything else is no message', () => {
  assert.deepEqual(readMessage('{"type":"join","nickname":"Anna"}'), { type: 'join', nickname: 'Anna' });
  assert.deepEqual(readMessage(PING), { type: 'ping' });
  for (const bad of ['', 'join', '[]', 'null', '"join"', '{"type":1}', '{"nickname":"Anna"}', new ArrayBuffer(4), undefined]) {
    assert.equal(readMessage(bad), null, String(bad));
  }
});

test('the heartbeat and its answer are fixed texts', () => {
  assert.deepEqual(JSON.parse(PING), { type: 'ping' });
  assert.deepEqual(JSON.parse(PONG), { type: 'pong' });
});

test(`a nickname is one trimmed line of 1–${LIMITS.nicknameLength} characters`, () => {
  assert.deepEqual(readNickname('  Anna\tB. '), { ok: true, nickname: 'Anna B.' });
  assert.deepEqual(readNickname('x'.repeat(LIMITS.nicknameLength)), { ok: true, nickname: 'x'.repeat(LIMITS.nicknameLength) });
  for (const bad of ['', '   ', 'x'.repeat(LIMITS.nicknameLength + 1), '\uD800', 7, null, undefined]) {
    assert.deepEqual(readNickname(bad), { ok: false, code: 'bad-request' }, String(bad));
  }
});

test('"Leader" is taken in every letter case: the members see the leader by that name', () => {
  for (const name of [LEADER_NAME, 'leader', ' LEADER ']) assert.deepEqual(readNickname(name), { ok: false, code: 'nickname-taken' }, name);
  assert.equal(readNickname('Leaders').ok, true);
});

test('two nicknames are the same with letter case ignored', () => {
  assert.equal(nicknameKey('Ďuro'), nicknameKey('ĎURO'));
  assert.equal(nicknameKey('Re\u0301ka'), nicknameKey('R\u00e9ka'));
  assert.notEqual(nicknameKey('Anna'), nicknameKey('Ana'));
});

test('an error message carries a code of the API and refuses any other', () => {
  assert.deepEqual(JSON.parse(errorMessage('rejected')), { type: 'error', code: 'rejected' });
  assert.throws(() => errorMessage('nope'), /Unknown error code/);
});

test('a message is too big past its bytes in UTF-8, a binary one by its bytes (T-210)', () => {
  assert.equal(tooBig('x'.repeat(LIMITS.messageBytes)), false);
  assert.equal(tooBig('x'.repeat(LIMITS.messageBytes + 1)), true);
  // 3 bytes each in UTF-8: fewer characters than the limit, more bytes.
  assert.equal(tooBig('€'.repeat(Math.floor(LIMITS.messageBytes / 3))), false);
  assert.equal(tooBig('€'.repeat(Math.floor(LIMITS.messageBytes / 3) + 1)), true);
  assert.equal(tooBig(new ArrayBuffer(LIMITS.messageBytes)), false);
  assert.equal(tooBig(new ArrayBuffer(LIMITS.messageBytes + 1)), true);
});
