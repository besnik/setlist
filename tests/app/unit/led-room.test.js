// The rules of a room this device leads (product spec live-room.md, *Start a room*,
// *Messages*; T-222): its record, its end, the room name, the lines of a refusal and the
// text sent to the band. Pure.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isOver, validateLedRoom } from '../../../app/src/domain/led-room.js';
import { cleanRoomName, roomNameError, roomNameOf } from '../../../app/src/domain/room-name.js';
import { inviteText, roomLine } from '../../../app/src/domain/room-messages.js';
import { ROOM_ERROR_CODES } from '../../../app/src/data/room/room-error.js';
import { dayAndTime } from '../../../app/src/domain/day-time.js';

const TIME = '2026-12-22T18:04:00.000Z';
const times = { createdAt: TIME, updatedAt: TIME };
const song = (id) => ({ id, title: id, artist: 'Band', key: '', format: 'chordpro', notation: 'international', text: '[C]la', ...times });
const ROOM = {
  pin: '4821', name: 'Friday gig', endsAt: TIME, leaderToken: 'the-token',
  setlist: { id: 's', name: 'Gig', songIds: ['a', 'b'], ...times }, songs: [song('a'), song('b')],
};

test('a record is a room only with every part of it, the songs exactly those of its setlist', () => {
  assert.deepEqual(validateLedRoom({ ...ROOM, more: 1 }), ROOM);
  const damaged = [
    null, 'room', { pin: 4821 }, { pin: '0821' }, { pin: '48210' }, { name: ' ' }, { endsAt: 'soon' }, { leaderToken: '' },
    { setlist: null }, { songs: [] }, { songs: [song('b'), song('a')] }, { songs: [song('a')] }, { songs: [song('a'), {}] },
  ];
  for (const change of damaged) {
    assert.equal(validateLedRoom(typeof change === 'object' && change ? { ...ROOM, ...change } : change), null, JSON.stringify(change));
  }
});

test('a room is over at its end', () => {
  assert.equal(isOver(ROOM, Date.parse(TIME) - 1), false);
  assert.equal(isOver(ROOM, Date.parse(TIME)), true);
});

test('the room name is one line of at most 40 characters', () => {
  assert.equal(cleanRoomName('  Friday\ngig '), 'Friday gig');
  assert.equal(roomNameError('Friday gig'), null);
  assert.equal(roomNameError(''), 'Enter a name.');
  assert.equal(roomNameError('x'.repeat(41)), 'Too long: 41 characters, at most 40.');
});

test('the filled-in name is the setlist name, cut between whole characters', () => {
  assert.equal(roomNameOf('Friday gig'), 'Friday gig');
  assert.equal(roomNameOf('x'.repeat(60)), 'x'.repeat(40));
  assert.equal(roomNameOf(`${'x'.repeat(39)}🎸`), 'x'.repeat(39), 'no half of an emoji');
  assert.equal(roomNameOf(`${'x'.repeat(39)} y`), 'x'.repeat(39));
});

test('every refusal has a line; an unknown one says live rooms are not available', () => {
  for (const code of [...ROOM_ERROR_CODES, 'something-new', 'constructor']) assert.match(roomLine(code), /^[A-Z].*\.$/, code);
  assert.equal(roomLine('something-new'), 'Live rooms are not available now. Try again later.');
  assert.equal(roomLine('constructor'), roomLine('something-new'));
  assert.equal(roomLine('key-rooms-limit'), 'You already lead 3 live rooms. End one first.');
});

test('the invitation holds the name, the link and the PIN, never the leader token', () => {
  assert.equal(inviteText(ROOM, 'https://example.com/#/join/4821'), 'Join our live room “Friday gig” in Setlist.\nPIN 4821 (in the app: Band → Join a room)\nNo app? https://example.com/#/join/4821');
});

test('the end of a room is said as today, tomorrow or a date', () => {
  const now = new Date(2026, 11, 31, 18, 4);
  const at = (...parts) => dayAndTime(new Date(...parts).toISOString(), now);
  assert.equal(at(2026, 11, 31, 23, 0), 'today at 23:00');
  assert.equal(at(2027, 0, 1, 18, 4), 'tomorrow at 18:04');
  assert.equal(at(2027, 0, 2, 18, 4), '2 January 2027 at 18:04');
});
