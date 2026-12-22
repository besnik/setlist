// The protocol of the live room as the app reads it (domain/room-protocol.js; server
// reference, "From the room to the app") and the codes of the room's errors
// (data/room/room-error.js; live-room.md, *Messages*).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readRoomMessage } from '../../../app/src/domain/room-protocol.js';
import { ROOM_ERROR_CODES, knownCode, roomError } from '../../../app/src/data/room/room-error.js';
import { ERRORS } from '../../../worker/src/limits.js';

const read = (message) => readRoomMessage(JSON.stringify(message));

test('messages with all their fields are read, optional ones may be missing', () => {
  const messages = [
    { type: 'waiting', name: 'Friday gig' },
    { type: 'room', pin: '4821', name: 'Friday gig', endsAt: '2026-12-23T18:00:00.000Z', song: 0, locked: false },
    { type: 'welcome', memberId: 'm', secret: 's', nickname: 'Anna', name: 'Friday gig', canSwitch: false, song: 3 },
    { type: 'welcome', memberId: 'm', nickname: 'Anna', name: 'Friday gig', canSwitch: true, song: 3 },
    { type: 'people', leaderOnline: true, members: [{ nickname: 'Anna', online: true }] },
    { type: 'people', leaderOnline: true, waiting: [{ id: 'r', nickname: 'Ben' }], members: [{ id: 'm', nickname: 'Anna', online: false, canSwitch: true }] },
    { type: 'pong' },
  ];
  for (const message of messages) assert.deepEqual(read(message), message);
});

test('a message of an unknown type, with a wrong or missing field, or no message at all is null', () => {
  const wrong = [
    { type: 'dance' }, { type: 'toString' }, { type: 'song' }, { type: 'song', song: -1 }, { type: 'song', song: 1.5 },
    { type: 'song', song: '1' }, { type: 'right', canSwitch: 1 }, { type: 'people', leaderOnline: true, members: [null] },
    { type: 'people', leaderOnline: true, members: [], waiting: [{ id: 'r' }] },
    { type: 'room', pin: '4821', name: 'x', endsAt: 'soon', song: 0, locked: false }, null, [], 'song', 5,
  ];
  for (const message of wrong) assert.equal(read(message), null, JSON.stringify(message));
  assert.equal(readRoomMessage('{not json'), null);
});

test('the app knows every error code of the server but the admin one; any other is unavailable', () => {
  const server = Object.keys(ERRORS).filter((code) => code !== 'unauthorized');
  assert.deepEqual([...ROOM_ERROR_CODES].sort(), [...server, 'offline'].sort());
  assert.equal(knownCode('room-full'), 'room-full');
  assert.equal(knownCode('a-newer-code'), 'unavailable');
  assert.equal(knownCode(undefined), 'unavailable');
  assert.throws(() => roomError('a-newer-code', 'x'), TypeError);
});
