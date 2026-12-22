// The current song of a live room as one device knows it (product spec live-room.md,
// *Switching songs*; domain/room-song.js; T-224).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NO_SONG, currentSong, songHeard, songOnEntry, songSent, songsDropped } from '../../../app/src/domain/room-song.js';

test('the song is where the room is; two quick switches of this device never show the first again', () => {
  assert.equal(currentSong(NO_SONG), null);
  let song = songOnEntry(2);
  assert.equal(currentSong(song), 2);
  song = songSent(songSent(song, 3), 4);
  assert.equal(currentSong(song), 4, 'at once, before the room confirms it');
  song = songHeard(song, 3);
  assert.equal(currentSong(song), 4, 'the first switch confirmed: still the last one');
  song = songHeard(song, 4);
  assert.equal(currentSong(song), 4);
  assert.equal(currentSong(songHeard(song, 0)), 0, 'somebody else switched after');
});

test('a switch of somebody else on the way does not confuse the own ones: the last one wins', () => {
  let song = songSent(songOnEntry(0), 1);
  song = songHeard(song, 7);
  assert.equal(currentSong(song), 1);
  song = songHeard(song, 1);
  assert.equal(currentSong(song), 1);
  // There and back again, all confirmed in order.
  for (const to of [2, 1, 2]) song = songSent(song, to);
  for (const to of [2, 1, 2]) {
    song = songHeard(song, to);
    assert.equal(currentSong(song), 2);
  }
});

test('a refused switch or a lost connection leaves what the room said', () => {
  assert.equal(currentSong(songsDropped(songSent(songOnEntry(5), 6))), 5);
  assert.equal(currentSong(songsDropped(songSent(NO_SONG, 6))), null);
});
