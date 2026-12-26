// Unit tests of the WebSocket messages of a room (worker/src/messages.js; T-207): what a
// client may send, the nickname's rules and the one form of an error message.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LIMITS } from '../../../worker/src/limits.js';
import { PING, PONG, errorMessage, nicknameKey, readMessage, readNickname, tooBig } from '../../../worker/src/messages.js';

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

test('the word for the leader in any language is taken in every letter case', () => {
  for (const name of ['Leader', 'leader', ' LEADER ', 'Kapelník', 'KAPELNÍK', 'Bandleader', 'kapelni\u0301k']) assert.deepEqual(readNickname(name), { ok: false, code: 'nickname-taken' }, name);
  // With a zero-width joiner and a soft hyphen it still looks the same.
  assert.deepEqual(readNickname('Lea\u200Dd\u00ADer'), { ok: false, code: 'nickname-taken' });
  assert.equal(readNickname('Leaders').ok, true);
});

test('two nicknames are the same with letter case ignored', () => {
  assert.equal(nicknameKey('Ďuro'), nicknameKey('ĎURO'));
  assert.equal(nicknameKey('Re\u0301ka'), nicknameKey('R\u00e9ka'));
  assert.notEqual(nicknameKey('Anna'), nicknameKey('Ana'));
});

// Zero-width joiner, soft hyphen, word joiner, variation selector, a C1 control.
test('two nicknames are the same when only invisible characters or the width of a space differ (T-250)', () => {
  for (const invisible of ['\u200D', '\u00AD', '\u2060', '\uFE0F', '\u0085']) {
    for (const name of [`An${invisible}na B`, `Anna B${invisible}`]) assert.equal(nicknameKey(name), nicknameKey('Anna B'), JSON.stringify(name));
  }
  for (const name of ['Anna  B', 'Anna\u00A0B', 'Anna\u3164B', 'Anna\uFFA0B', 'Anna\u2800B', 'Anna \u200D B', 'Anna B \u200D']) assert.equal(nicknameKey(name), nicknameKey('Anna B'), JSON.stringify(name));
  assert.equal(nicknameKey('Re\u200D\u0301ka'), nicknameKey('R\u00e9ka'));
  assert.notEqual(nicknameKey('Anna B'), nicknameKey('AnnaB'));
});

test('an emoji of several joined characters is kept as written (T-250)', () => {
  assert.deepEqual(readNickname('Anna 👩\u200D🎤'), { ok: true, nickname: 'Anna 👩\u200D🎤' });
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
