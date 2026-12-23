// Unit tests of the upload of *Create room* (worker/src/room-file.js; T-205): the room
// name, exactly one setlist of 1–50 songs with all its songs and no other, no damaged
// record; what the room keeps is written again from the checked records only.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readLibraryFile } from '../../../app/src/domain/library-file.js';
import { LIMITS } from '../../../worker/src/limits.js';
import { readRoomUpload, roomFileText, roomName } from '../../../worker/src/room-file.js';
import { setlistFile, song, songId } from '../room-upload.js';

const read = (upload) => readRoomUpload(typeof upload === 'string' ? upload : JSON.stringify(upload));
const BAD = { ok: false, code: 'bad-request' };

test('a room name is one line of 1–40 characters after cleaning', () => {
  assert.equal(roomName('  Friday gig  '), 'Friday gig');
  assert.equal(roomName('Friday\ngig'), 'Friday gig');
  assert.equal(roomName('x'.repeat(LIMITS.roomNameLength)), 'x'.repeat(40));
  for (const name of ['', '   ', 'x'.repeat(41), 'Gig \ud800', 42, null, undefined, ['gig']]) assert.equal(roomName(name), null, String(name));
});

test('a valid upload gives the cleaned name and the songs in the setlist\'s order', () => {
  const file = setlistFile(3);
  file.setlists[0].songIds.reverse();
  const upload = read({ name: ' Friday gig ', file });
  assert.equal(upload.ok, true);
  assert.equal(upload.name, 'Friday gig');
  assert.deepEqual(upload.songs.map((item) => item.id), [songId(3), songId(2), songId(1)]);
  assert.equal(upload.setlist.name, 'Friday gig');
});

test('a setlist of the limit\'s songs is taken, one more is too big', () => {
  assert.equal(read({ name: 'Gig', file: setlistFile(LIMITS.songsPerSetlist) }).ok, true);
  assert.deepEqual(read({ name: 'Gig', file: setlistFile(LIMITS.songsPerSetlist + 1) }), { ok: false, code: 'too-big' });
});

test('anything but the body { name, file } is a bad request', () => {
  for (const upload of ['not JSON', '[]', 'null', { file: setlistFile(1) }, { name: 'Gig' }, { name: 'Gig', file: 'text' }, { name: '', file: setlistFile(1) }]) {
    assert.deepEqual(read(upload), BAD, JSON.stringify(upload));
  }
});

test('a file that the import would refuse is a bad request', () => {
  for (const change of [{ app: 'other' }, { jsonVersion: 2 }, { songs: 'none' }, { setlists: undefined }]) {
    assert.deepEqual(read({ name: 'Gig', file: { ...setlistFile(1), ...change } }), BAD, JSON.stringify(change));
  }
});

test('only exactly one setlist with all its songs and no other is taken', () => {
  const twoSetlists = setlistFile(2);
  twoSetlists.setlists.push({ ...twoSetlists.setlists[0], id: '7a1b2c3d-0000-4000-8000-000000000002' });
  const noSetlist = { ...setlistFile(1), setlists: [] };
  const emptySetlist = setlistFile(1);
  emptySetlist.setlists[0].songIds = [];
  emptySetlist.songs = [];
  const missingSong = setlistFile(2);
  missingSong.songs.pop();
  const otherSong = setlistFile(2);
  otherSong.songs.push(song(99));
  const songOutside = setlistFile(2);
  songOutside.setlists[0].songIds.pop();
  for (const [name, file] of Object.entries({ twoSetlists, noSetlist, emptySetlist, missingSong, otherSong, songOutside })) {
    assert.deepEqual(read({ name: 'Gig', file }), BAD, name);
  }
});

test('a song\'s text keeps the limit of the app\'s song format: 50,000 characters', () => {
  const longest = setlistFile(1);
  longest.songs[0].text = 'x'.repeat(50_000);
  assert.equal(read({ name: 'Gig', file: longest }).ok, true);
  longest.songs[0].text += 'x';
  assert.deepEqual(read({ name: 'Gig', file: longest }), BAD);
});

test('a damaged record is refused, not left out', () => {
  const damagedSong = setlistFile(2);
  damagedSong.songs[1] = song(2, { title: '' });
  const tooLongText = setlistFile(1);
  tooLongText.songs[0].text = 'x'.repeat(50_001);
  const twice = setlistFile(2);
  twice.songs[1] = song(1);
  const damagedSetlist = setlistFile(1);
  damagedSetlist.setlists[0].name = '';
  for (const [name, file] of Object.entries({ damagedSong, tooLongText, twice, damagedSetlist })) {
    assert.deepEqual(read({ name: 'Gig', file }), BAD, name);
  }
});

test('what the room keeps is a Setlist file of the checked records only', () => {
  const file = setlistFile(2);
  file.songs[0].secret = 'x'.repeat(1000);
  file.extra = { other: 'data' };
  file.setlists[0].songIds.reverse();
  const upload = read({ name: 'Gig', file });
  const text = roomFileText(upload, Date.UTC(2026, 11, 21, 18));
  assert.ok(!text.includes('secret') && !text.includes('other'));
  const kept = readLibraryFile(text);
  assert.equal(kept.ok, true);
  assert.equal(JSON.parse(text).exportedAt, '2026-12-21T18:00:00.000Z');
  assert.deepEqual(kept.file.songs.map((item) => item.id), [songId(2), songId(1)]);
  assert.deepEqual(kept.file.setlists[0].songIds, [songId(2), songId(1)]);
});

// The app leaves the note out itself; a changed client may send one (live-room.md, Privacy).
test('a private note never reaches the room (T-250)', () => {
  const file = setlistFile(2);
  file.songs[1].privateNote = 'Capo 3';
  const upload = read({ name: 'Gig', file });
  assert.equal(upload.ok, true);
  assert.ok(!JSON.stringify(upload).includes('Capo 3'));
  const text = roomFileText(upload, 0);
  assert.ok(!text.includes('privateNote') && !text.includes('Capo 3'));
});
