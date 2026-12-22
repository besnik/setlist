// The guest setlist (product spec live-room.md, Guest setlist): the check of its record
// (domain/guest-setlist.js). It comes from other people, so anything damaged is refused as
// a whole: a missing song would shift the positions a room switches by.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateGuestSetlist } from '../../../app/src/domain/guest-setlist.js';
import { withTranspose } from '../../../app/src/domain/songs.js';

const times = { createdAt: '2026-12-01T10:00:00.000Z', updatedAt: '2026-12-01T10:00:00.000Z' };
const song = (id) => ({ id, title: `Song ${id}`, artist: '', key: 'C', text: 'la', format: 'plain', notation: 'international', ...times });
const guest = (changes) => ({
  id: 'guest', roomName: 'Barn', receivedAt: '2026-12-22T18:04:00.000Z',
  setlist: { id: 's', name: 'Friday', songIds: ['a', 'b'], ...times }, songs: [song('a'), song('b')], ...changes,
});

test('a good record is kept, without the fields the app does not know', () => {
  assert.deepEqual(validateGuestSetlist(guest()), guest());
  assert.deepEqual(validateGuestSetlist(guest({ extra: 1, songs: [{ ...song('a'), extra: 1 }, song('b')] })), guest());
});

test('no record or a damaged one is no guest setlist', () => {
  const damaged = {
    'another id': { id: 'other' },
    'no room name': { roomName: ' ' },
    'a room name longer than a room can have': { roomName: 'x'.repeat(41) },
    'a room name that is not text': { roomName: { toString: 'x' } },
    'a time that is not one': { receivedAt: 'yesterday' },
    'a damaged setlist': { setlist: { ...guest().setlist, name: 7 } },
    'songs that are not a list': { songs: {} },
    'a damaged song': { songs: [song('a'), { ...song('b'), text: 5 }] },
    'a song missing': { songs: [song('a')] },
    'another order': { songs: [song('b'), song('a')] },
    'no songs': { songs: [], setlist: { ...guest().setlist, songIds: [] } },
  };
  for (const [name, changes] of Object.entries(damaged)) assert.equal(validateGuestSetlist(guest(changes)), null, name);
  for (const none of [undefined, null, 'text']) assert.equal(validateGuestSetlist(none), null);
});

// songs.md, Transpose: 0 is as written, stored as no field; a bad shift is never saved.
test('withTranspose sets the transposition and nothing else', () => {
  assert.deepEqual(withTranspose(song('a'), -3), { ...song('a'), transpose: -3 });
  assert.deepEqual(withTranspose({ ...song('a'), transpose: 2 }, 0), song('a'));
  assert.throws(() => withTranspose(song('a'), 12), TypeError);
});
