// The place where a setlist was left in play mode (product spec play-mode.md, "Continue"):
// reading what is stored, the 12-hour lifetime and the song the Setlist screen marks,
// and the one its keys start at (keyboard-and-pedal.md, "Choosing in a list").

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RESUME_MAX_AGE_MS, continueSongId, readResumes, startSongId, withResume } from '../../../app/src/domain/resume.js';

const NOW = Date.parse('2026-12-01T20:00:00.000Z');
const place = (setlistId, songId, at = NOW - 1000) => ({ setlistId, songId, at });

// Rule: a place older than 12 hours is forgotten; one just under 12 hours still counts.
test('a place lives for 12 hours', () => {
  const stored = JSON.stringify([place('a', 's', NOW - RESUME_MAX_AGE_MS + 1), place('b', 's', NOW - RESUME_MAX_AGE_MS)]);
  assert.deepEqual(readResumes(stored, NOW).map((p) => p.setlistId), ['a']);
});

// A place is a convenience: stored text of the wrong shape, from the future or not JSON
// gives no places and never an error.
test('damaged stored text gives no places', () => {
  for (const text of [null, '', 'not json', '{}', '"x"', '7', 'null']) assert.deepEqual(readResumes(text, NOW), [], String(text));
  const bad = [null, 7, 'x', {}, place('a', 1), { ...place('a', 's'), at: 'now' }, { ...place('a', 's'), at: NaN }, place('a', 's', NOW + 1), { setlistId: 5, songId: 's', at: NOW }];
  assert.deepEqual(readResumes(JSON.stringify(bad), NOW), []);
  assert.deepEqual(readResumes(JSON.stringify([{ ...place('a', 's'), extra: 'x' }]), NOW), [place('a', 's')]);
});

// Setting a place replaces the one of the same setlist and keeps the others.
test('setting a place', () => {
  const list = [place('a', '1'), place('b', '2')];
  assert.deepEqual(withResume(list, place('a', '3')), [place('b', '2'), place('a', '3')]);
  assert.deepEqual(withResume(list, place('c', '3')), [...list, place('c', '3')]);
});

// Rules (Continue): the song to continue with is the remembered one when it is still in
// the setlist and is neither the first nor the last song.
test('the song to continue with', () => {
  const songs = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  assert.equal(continueSongId(place('x', 'b'), songs), 'b');
  assert.equal(continueSongId(place('x', 'c'), [...songs, { id: 'd' }]), 'c');
  assert.equal(continueSongId(place('x', 'c'), songs), null, 'the last song: the setlist was played to its end');
  assert.equal(continueSongId(place('x', 'a'), songs), null, 'the first song: Continue would be Play');
  assert.equal(continueSongId(place('x', 'gone'), songs), null, 'the song is no longer in the setlist');
  assert.equal(continueSongId(null, songs), null);
  assert.equal(continueSongId(place('x', 'a'), []), null);
});

// Rule (the start row of the Setlist screen): after play mode the song shown last, also the
// first or the last one; else the song to continue with; else the first song.
test('the song the keys start at', () => {
  const songs = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  assert.equal(startSongId(place('x', 'c'), songs, true), 'c');
  assert.equal(startSongId(place('x', 'a'), songs, true), 'a');
  assert.equal(startSongId(place('x', 'gone'), songs, true), 'a');
  assert.equal(startSongId(null, songs, true), 'a', 'the storage refused the place');
  assert.equal(startSongId(place('x', 'b'), songs, false), 'b');
  assert.equal(startSongId(place('x', 'c'), songs, false), 'a', 'played to its end earlier');
  assert.equal(startSongId(null, [], false), null);
});
