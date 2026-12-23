// Setlists in the domain (product spec setlists.md): the name rules, the check of a
// record read from storage, the order of the Setlists screen, the count labels and
// the operations on a setlist's songs, the play queue and the song play mode shows
// after a delete (domain/setlists.js).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  SETLIST_LIMITS, applySelection, cleanSetlistName, moveSong, removeSong, sameSongs, setlistCountLabel,
  setlistExport, setlistIsFull, setlistsExport, setlistNameErrors, setlistSongs, setlistSongsError, songAfterDelete, sortSetlists, validateSetlist, withSongMembership,
} from '../../../app/src/domain/setlists.js';
import { SAMPLE_SETLISTS } from '../../../app/src/data/sample-setlists.js';
import { SAMPLE_SONGS } from '../../../app/src/data/sample-songs.js';
import { validateSong } from '../../../app/src/domain/song-fields.js';

const record = (changes = {}) => ({
  id: '3f2a91c4-0000-4000-8000-000000000000', name: 'Friday gig', songIds: ['a', 'b'],
  createdAt: '2026-11-28T09:30:00.000Z', updatedAt: '2026-12-02T18:00:00.000Z', ...changes,
});

// Rule (Name): the name is cleaned like a one-line song field.
test('cleanSetlistName trims and turns tabs and line breaks into spaces', () => {
  assert.equal(cleanSetlistName('  Friday\tgig\nnow '), 'Friday gig now');
  assert.equal(cleanSetlistName('​'), '');
});

// Rules (Name): required; at most 100 characters, with the field's number in the message.
test('setlistNameErrors asks for a name and refuses one that is too long', () => {
  assert.deepEqual(setlistNameErrors('Friday gig'), []);
  assert.deepEqual(setlistNameErrors(''), ['Enter a name.']);
  assert.deepEqual(setlistNameErrors('   '), ['Enter a name.']);
  assert.deepEqual(setlistNameErrors('x'.repeat(100)), []);
  assert.deepEqual(setlistNameErrors('x'.repeat(130)), ['Too long: 130 characters, at most 100.']);
  assert.deepEqual(setlistNameErrors('🎸'.repeat(51)), ['Too long: 102 characters, at most 100.']);
});

// Rule (Choose songs): at most 500 songs, with the number in the message.
test('setlistSongsError refuses more than 500 songs', () => {
  assert.equal(SETLIST_LIMITS.songs, 500);
  assert.equal(setlistSongsError(500), null);
  assert.equal(setlistSongsError(530), 'Too many songs: 530, at most 500.');
});

// Rule (Saved on the device): a valid record becomes a Setlist with only its fields, as a copy.
test('validateSetlist keeps a valid record as a copy with only the type fields', () => {
  const stored = record({ extra: 'x' });
  const setlist = validateSetlist(stored);
  assert.deepEqual(setlist, record());
  setlist.songIds.push('c');
  assert.deepEqual(stored.songIds, ['a', 'b']);
  assert.notEqual(validateSetlist(record({ songIds: [] })), null);
  assert.notEqual(validateSetlist(record({ name: 'x'.repeat(100) })), null);
});

// Rule (Saved on the device): a damaged setlist (wrong types, a name too long, more
// than 500 songs or a song twice, a missing id) is left out.
test('validateSetlist rejects damaged records', () => {
  const damaged = [
    null, 'text', 42, [],
    record({ id: undefined }), record({ id: '' }), record({ id: 7 }),
    record({ name: 12 }), record({ name: undefined }), record({ name: '' }), record({ name: 'x'.repeat(101) }),
    record({ songIds: 'a,b' }), record({ songIds: undefined }), record({ songIds: ['a', 3] }), record({ songIds: ['a', ''] }),
    record({ songIds: ['a', 'b', 'a'] }), record({ songIds: Array.from({ length: 501 }, (_, i) => `s${i}`) }),
    record({ id: 'x'.repeat(101) }), record({ id: 'a\uD800' }), record({ songIds: ['x'.repeat(101)] }), record({ songIds: ['\uDC00a'] }),
    record({ createdAt: 'yesterday' }), record({ updatedAt: undefined }),
  ];
  for (const value of damaged) assert.equal(validateSetlist(value), null, JSON.stringify(value)?.slice(0, 80));
  assert.notEqual(validateSetlist(record({ songIds: Array.from({ length: 500 }, (_, i) => `s${i}`) })), null);
});

// Rule (Sample setlist): the sample setlist is valid and names five sample songs in order.
test('the sample setlist is valid and names sample songs', () => {
  const [sample] = SAMPLE_SETLISTS;
  const now = '2026-11-29T10:00:00.000Z';
  assert.notEqual(validateSetlist({ ...sample, createdAt: now, updatedAt: now }), null);
  const titles = setlistSongs({ ...sample, createdAt: now, updatedAt: now }, SAMPLE_SONGS).map((song) => song.title);
  assert.deepEqual(titles, ['Amazing Grace', 'Greensleeves', 'House of the Rising Sun', 'When the Saints Go Marching In', 'A od Prešova']);
  assert.equal(sample.name, 'Sample setlist');
});

// Rule (Sample setlist, M210): the second sample setlist, "Campfire evening", is valid and names four sample songs in order.
test('the Campfire evening sample setlist is valid and names sample songs', () => {
  const campfire = SAMPLE_SETLISTS.find((setlist) => setlist.id === 'sample-campfire-evening');
  assert.equal(SAMPLE_SETLISTS.length, 2);
  const now = '2026-11-29T10:00:00.000Z';
  assert.notEqual(validateSetlist({ ...campfire, createdAt: now, updatedAt: now }), null);
  const titles = setlistSongs({ ...campfire, createdAt: now, updatedAt: now }, SAMPLE_SONGS).map((song) => song.title);
  assert.deepEqual(titles, ['Oh! Susanna', 'Teče voda, teče', 'Shenandoah', 'Tancuj, tancuj, vykrúcaj']);
  assert.equal(campfire.name, 'Campfire evening');
});

// Rule (Setlists screen): the last changed first; the same moment by name (case and
// accents ignored), then by id.
test('sortSetlists puts the last changed first, then by name and id', () => {
  const at = (updatedAt, name, id) => record({ id, name, updatedAt });
  const setlists = [
    at('2026-11-01T10:00:00.000Z', 'Old', 'o'),
    at('2026-11-05T10:00:00.000Z', 'zebra', 'z'),
    at('2026-11-05T10:00:00.000Z', 'Čaj', 'c2'),
    at('2026-11-05T10:00:00.000Z', 'caj', 'c1'),
    at('2026-11-09T10:00:00.000Z', 'Newest', 'n'),
  ];
  assert.deepEqual(sortSetlists(setlists).map((setlist) => setlist.id), ['n', 'c1', 'c2', 'z', 'o']);
  assert.equal(setlists[0].id, 'o');
});

// Rule (Setlists screen): "1 setlist", "2 setlists", "0 setlists".
test('setlistCountLabel uses the singular for one', () => {
  assert.equal(setlistCountLabel(0), '0 setlists');
  assert.equal(setlistCountLabel(1), '1 setlist');
  assert.equal(setlistCountLabel(2), '2 setlists');
});

// Rule (Saved on the device): a song that does not exist is left out of the list.
test('setlistSongs gives the songs in the setlist order and leaves out unknown ids', () => {
  const songs = [{ id: 'a', title: 'A' }, { id: 'b', title: 'B' }, { id: 'c', title: 'C' }];
  const titles = setlistSongs(record({ songIds: ['c', 'gone', 'a'] }), /** @type {any} */ (songs)).map((song) => song.title);
  assert.deepEqual(titles, ['C', 'A']);
});

// Rule (play-mode.md, The play queue): a damaged song record is left out of the queue,
// as on the Setlist screen — the repository drops it (validateSong), so its id has no song.
test('a damaged song is left out of the play queue', () => {
  const time = '2026-12-01T10:00:00.000Z';
  const song = (id) => ({ id, title: id, artist: '', key: '', format: 'plain', text: 'C', createdAt: time, updatedAt: time });
  const stored = [song('first'), { id: 'damaged', title: 42 }, song('third')];
  const songs = stored.map(validateSong).filter((valid) => valid !== null);
  const queue = setlistSongs(record({ songIds: ['first', 'damaged', 'third'] }), songs);
  assert.deepEqual(queue.map((valid) => valid.id), ['first', 'third']);
});

// Rule (play-mode.md, Edit the current song): after Delete song, play mode shows the song
// that came after the deleted one; at the last song the one before it; at the only song
// none (play mode ends at the Setlist screen).
test('songAfterDelete gives the next song, else the one before, else none', () => {
  const ids = ['a', 'b', 'c'];
  assert.equal(songAfterDelete(ids, 0), 'b');
  assert.equal(songAfterDelete(ids, 1), 'c');
  assert.equal(songAfterDelete(ids, 2), 'b');
  assert.equal(songAfterDelete(['only'], 0), null);
  assert.deepEqual(ids, ['a', 'b', 'c']);
});

// Rules (Order and remove): Move up / down swap with the neighbour, not past the ends;
// Remove keeps the order of the others. The input is not changed.
test('moveSong and removeSong change a copy of the list', () => {
  const ids = ['a', 'b', 'c'];
  assert.deepEqual(moveSong(ids, 1, -1), ['b', 'a', 'c']);
  assert.deepEqual(moveSong(ids, 1, 1), ['a', 'c', 'b']);
  assert.deepEqual(moveSong(ids, 0, -1), ['a', 'b', 'c']);
  assert.deepEqual(moveSong(ids, 2, 1), ['a', 'b', 'c']);
  assert.deepEqual(removeSong(ids, 'b'), ['a', 'c']);
  assert.deepEqual(removeSong(ids, 'x'), ['a', 'b', 'c']);
  assert.deepEqual(ids, ['a', 'b', 'c']);
});

// Rule (Choose songs): checked songs keep their order, unchecked ones go, newly
// checked ones are added at the end in the order they were checked.
test('applySelection keeps, removes and appends in the order checked', () => {
  assert.deepEqual(applySelection(['a', 'b', 'c'], ['e', 'c', 'a', 'd']), ['a', 'c', 'e', 'd']);
  assert.deepEqual(applySelection(['a', 'b'], []), []);
  assert.deepEqual(applySelection([], ['x', 'y', 'x']), ['x', 'y']);
});

// Rule (Add to setlist from a song): added at the end, or taken out; the others keep their order.
test('withSongMembership adds at the end or removes', () => {
  assert.deepEqual(withSongMembership(['a', 'b'], 'c', true), ['a', 'b', 'c']);
  assert.deepEqual(withSongMembership(['a', 'b'], 'a', true), ['a', 'b']);
  assert.deepEqual(withSongMembership(['a', 'b'], 'a', false), ['b']);
  assert.deepEqual(withSongMembership(['a', 'b'], 'c', false), ['a', 'b']);
});

// Rules (Rename, Choose songs): nothing changed means nothing to save.
test('sameSongs compares the songs and their order', () => {
  assert.equal(sameSongs(['a', 'b'], ['a', 'b']), true);
  assert.equal(sameSongs(['a', 'b'], ['b', 'a']), false);
  assert.equal(sameSongs(['a'], ['a', 'b']), false);
});

// Rule (Choose songs): given nothing changed — also after a song was checked and
// unchecked, or unchecked and checked again — Done saves nothing.
test('a selection that changes nothing is the same as the stored songs', () => {
  const stored = ['a', 'b', 'c'];
  assert.equal(sameSongs(stored, applySelection(stored, ['a', 'b', 'c'])), true);
  assert.equal(sameSongs(stored, applySelection(stored, ['a', 'c', 'b'])), true); // b unchecked and checked again keeps its place
  assert.equal(sameSongs(stored, applySelection(stored, ['a', 'b'])), false);
  assert.equal(sameSongs(stored, applySelection(stored, ['a', 'b', 'c', 'x'])), false);
});

// Rule (Add to setlist): a setlist with 500 songs takes no more.
test('a setlist is full at 500 songs', () => {
  assert.equal(setlistIsFull(499), false);
  assert.equal(setlistIsFull(500), true);
});

// Rules (import-export.md, Export a setlist): the setlist's songs in its order; a song
// that no longer exists is left out of the songs and of the setlist's ids; the setlist
// keeps its times; an empty setlist is exported with no songs.
test('setlistExport holds the setlist and its songs that exist, in its order', () => {
  const song = (id) => ({ id, title: id });
  const setlist = record({ songIds: ['c', 'gone', 'a'] });
  const content = setlistExport(setlist, [song('a'), song('b'), song('c')]);
  assert.deepEqual(content.songs.map(({ id }) => id), ['c', 'a']);
  assert.deepEqual(content.setlists, [{ ...setlist, songIds: ['c', 'a'] }]);
  assert.deepEqual(setlist.songIds, ['c', 'gone', 'a']);
  assert.deepEqual(setlistExport(record({ songIds: [] }), [song('a')]), { songs: [], setlists: [record({ songIds: [] })] });
});

// Rules (import-export.md, Export setlists): the chosen setlists in their order, each
// without the ids of songs that no longer exist; their songs once each, in the order
// of the given songs; an empty setlist is in the file; no setlists, no songs.
test('setlistsExport holds the setlists and their songs once, in the order of the songs', () => {
  const song = (id) => ({ id, title: id });
  const songs = [song('a'), song('b'), song('c'), song('d')];
  const first = record({ id: 'one', songIds: ['c', 'gone', 'a'] });
  const second = record({ id: 'two', songIds: ['a', 'b'] });
  const empty = record({ id: 'three', songIds: [] });
  const content = setlistsExport([second, first, empty], songs);
  assert.deepEqual(content.songs.map(({ id }) => id), ['a', 'b', 'c']);
  assert.deepEqual(content.setlists, [second, { ...first, songIds: ['c', 'a'] }, empty]);
  assert.deepEqual(first.songIds, ['c', 'gone', 'a']);
  assert.deepEqual(setlistsExport([], songs), { songs: [], setlists: [] });
});
