// The Setlist file (product spec import-export.md, "The Setlist file" and "Checking
// the file"; ADR P-0010): writing the file, reading and checking it, the records inside
// (domain/library-file.js, domain/library-file-records.js).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  FILE_LIMITS, FILE_MARKER, JSON_VERSION, fileSizeError, readLibraryFile, writeLibraryFile,
} from '../../../app/src/domain/library-file.js';
import { checkFileSetlist, checkFileSong, checkFileSongs } from '../../../app/src/domain/library-file-records.js';
import { changeTime } from '../../../app/src/domain/change-time.js';
import { validateSong } from '../../../app/src/domain/song-fields.js';
import { validateDeletionMark } from '../../../app/src/domain/sync-file.js';
import { SAMPLE_SONGS } from '../../../app/src/data/sample-songs.js';
import { SAMPLE_SETLISTS } from '../../../app/src/data/sample-setlists.js';
import { ATTACK_FIELDS, ATTACK_ID, ATTACK_TEXTS } from '../attack-strings.js';

const TIME = '2026-11-30T18:04:00.000Z';
const song = (changes = {}) => ({
  id: 's1', title: 'Song', artist: 'Band', key: 'Am', format: 'plain', notation: 'german', text: 'Am\nla la',
  createdAt: '2026-11-28T09:30:00.000Z', updatedAt: '2026-12-02T18:00:00.000Z', ...changes,
});
const setlist = (changes = {}) => ({
  id: 'l1', name: 'Friday gig', songIds: ['s1'], createdAt: '2026-11-28T09:30:00.000Z', updatedAt: '2026-12-02T18:00:00.000Z', ...changes,
});
const fileText = (changes = {}) => JSON.stringify({ app: 'setlist', jsonVersion: 1, exportedAt: TIME, songs: [song()], setlists: [setlist()], ...changes });
const read = (changes) => readLibraryFile(fileText(changes));
const errorOf = (text) => {
  const result = readLibraryFile(text);
  assert.equal(result.ok, false, 'expected an error');
  return result.ok ? null : result.error;
};

// ADR P-0010: every later version of the app reads version 1 files. This file is fixed;
// never change it — add a new file for a new version.
test('a fixed version 1 file is read with all its fields', () => {
  const text = readFileSync(new URL('./fixtures/setlist-file-v1.json', import.meta.url), 'utf8');
  const result = readLibraryFile(text);
  assert.equal(result.ok, true);
  const { songs, setlists, damaged } = result.file;
  assert.deepEqual(damaged, { songs: 0, setlists: 0 });
  assert.deepEqual(songs[0], {
    id: '3f2a91c4-0000-4000-8000-000000000001', title: 'Tichá noc', artist: 'Franz X. Gruber', key: 'G',
    text: '{start_of_verse}\n[G]Tichá noc, [D]svätá [G]noc\n{end_of_verse}', format: 'chordpro', notation: 'german',
    source: 'akordy.sk', importedAt: '2026-11-01', createdAt: '2026-11-28T09:30:00.000Z', updatedAt: '2026-11-29T10:00:00.000Z',
  });
  assert.equal(songs[1].title, 'Amazing Grace');
  assert.equal('source' in songs[1], false);
  assert.equal('importedAt' in songs[1], false);
  assert.deepEqual(setlists, [{
    id: '7c1d0e2b-0000-4000-8000-000000000001', name: 'Friday gig',
    songIds: ['3f2a91c4-0000-4000-8000-000000000002', '3f2a91c4-0000-4000-8000-000000000001'],
    createdAt: '2026-11-29T12:00:00.000Z', updatedAt: '2026-11-29T12:30:00.000Z',
  }]);
});

// ADR P-0010: the shape of the file — marker, version, time of the export, the lists;
// source and importedAt only when the song has them; only the known fields.
test('writeLibraryFile writes the marker, the version and the records with their fields', () => {
  const withSource = song({ id: 's2', source: 'akordy.sk', importedAt: '2026-11-01' });
  const text = writeLibraryFile({ songs: [{ ...song(), extra: 'not written' }, withSource], setlists: [setlist()] }, TIME);
  const data = JSON.parse(text);
  assert.deepEqual(Object.keys(data), ['app', 'jsonVersion', 'exportedAt', 'songs', 'setlists']);
  assert.equal(data.app, FILE_MARKER);
  assert.equal(data.jsonVersion, JSON_VERSION);
  assert.equal(data.exportedAt, TIME);
  assert.deepEqual(Object.keys(data.songs[0]), ['id', 'title', 'artist', 'key', 'format', 'notation', 'text', 'createdAt', 'updatedAt']);
  assert.deepEqual(Object.keys(data.songs[1]),
    ['id', 'title', 'artist', 'key', 'format', 'notation', 'text', 'source', 'importedAt', 'createdAt', 'updatedAt']);
  assert.deepEqual(data.setlists, [setlist()]);
  assert.ok(text.endsWith('\n'));
});

// Rule (T-098): the transposition is written after the notation when the song has one;
// read back as it was; a missing or bad one counts as 0 (left out).
test('the transposition is written and read back; a bad one counts as 0', () => {
  const data = JSON.parse(writeLibraryFile({ songs: [song({ transpose: -3 })], setlists: [] }, TIME));
  assert.deepEqual(Object.keys(data.songs[0]), ['id', 'title', 'artist', 'key', 'format', 'notation', 'transpose', 'text', 'createdAt', 'updatedAt']);
  assert.equal(data.songs[0].transpose, -3);
  assert.equal(checkFileSong(song({ transpose: -3 })).transpose, -3);
  for (const bad of [0, 12, 'x', 2.5]) assert.equal('transpose' in checkFileSong(song({ transpose: bad })), false, String(bad));
});

// Rule: either list may be empty (an empty backup is still written).
test('an empty library is written as a file with two empty lists', () => {
  const data = JSON.parse(writeLibraryFile({ songs: [], setlists: [] }, TIME));
  assert.deepEqual(data.songs, []);
  assert.deepEqual(data.setlists, []);
});

// Rule (Export a setlist): an empty setlist is exported too, with no songs.
test('an empty setlist is written with no songs and read back', () => {
  const empty = setlist({ songIds: [] });
  const text = writeLibraryFile({ songs: [], setlists: [empty] }, TIME);
  assert.deepEqual(JSON.parse(text).setlists, [empty]);
  assert.deepEqual(readLibraryFile(text).file, { songs: [], setlists: [empty], damaged: { songs: 0, setlists: 0 } });
});

// What is written is read back the same: the sample songs and setlist round-trip.
test('a written file is read back with the same songs and setlists', () => {
  const times = { createdAt: TIME, updatedAt: TIME };
  const songs = SAMPLE_SONGS.map((sample) => ({ ...sample, ...times }));
  const setlists = SAMPLE_SETLISTS.map((sample) => ({ ...sample, ...times }));
  const result = readLibraryFile(writeLibraryFile({ songs, setlists }, TIME));
  assert.equal(result.ok, true);
  assert.deepEqual(result.file, { songs, setlists, damaged: { songs: 0, setlists: 0 } });
});

// Rule (Checking the file): larger than 20 MB, checked before it is read; the size rounded up.
test('fileSizeError refuses a file over 20 MB with its size rounded up', () => {
  const MB = 1024 * 1024;
  assert.equal(fileSizeError(0), null);
  assert.equal(fileSizeError(FILE_LIMITS.bytes), null);
  assert.deepEqual(fileSizeError(FILE_LIMITS.bytes + 1), { code: 'too-big', megabytes: 21 });
  assert.deepEqual(fileSizeError(24.2 * MB), { code: 'too-big', megabytes: 25 });
});

// Rule (Checking the file): not JSON, no marker, a missing or wrong jsonVersion, or a
// list missing or not a list — "This is not a Setlist file."
test('a file that is not JSON or not a Setlist file is refused', () => {
  const notSetlistFile = { code: 'not-setlist-file' };
  const texts = [
    '', 'not json', '{', '{"app":"setlist",}', 'null', '42', '"setlist"', '[]', '[{"app":"setlist"}]',
    '<html><script>alert(1)</script></html>',
    fileText({ app: undefined }), fileText({ app: 'Setlist' }), fileText({ app: 'other' }),
    fileText({ jsonVersion: undefined }), fileText({ jsonVersion: 0 }), fileText({ jsonVersion: -1 }),
    fileText({ jsonVersion: 1.5 }), fileText({ jsonVersion: '1' }), fileText({ jsonVersion: null }),
    fileText({ jsonVersion: 1e300 }),
    fileText({ songs: undefined }), fileText({ setlists: undefined }), fileText({ songs: {} }),
    fileText({ setlists: 'x' }), fileText({ songs: null }),
  ];
  for (const text of texts) assert.deepEqual(errorOf(text), notSetlistFile, text);
});

// Robustness: a byte order mark before the JSON (some editors write one) is ignored.
test('a byte order mark at the start is ignored', () => {
  assert.equal(readLibraryFile(`﻿${fileText()}`).ok, true);
});

// Rule (Checking the file): a newer version of the file format — "made by a newer
// version of Setlist"; refused before its lists are looked at.
test('a file of a newer version is refused, whatever its lists hold', () => {
  assert.deepEqual(errorOf(fileText({ jsonVersion: 2 })), { code: 'newer-version' });
  assert.deepEqual(errorOf(fileText({ jsonVersion: 2, songs: undefined, setlists: 'renamed' })), { code: 'newer-version' });
});

// Rule (Checking the file): more than 5000 songs or 1000 setlists, with the number.
test('a file with too many songs or setlists is refused with the number', () => {
  const songs = Array.from({ length: FILE_LIMITS.songs + 1 }, (_, index) => song({ id: `s${index}` }));
  assert.deepEqual(errorOf(fileText({ songs })), { code: 'too-many-songs', count: 5001 });
  const setlists = Array.from({ length: FILE_LIMITS.setlists + 1 }, (_, index) => setlist({ id: `l${index}` }));
  assert.deepEqual(errorOf(fileText({ setlists })), { code: 'too-many-setlists', count: 1001 });
  assert.equal(read({ songs: songs.slice(1), setlists: setlists.slice(1) }).ok, true);
});

// Rule (Checking the file): no song and no setlist in it can be read.
test('a file with nothing usable is refused as empty', () => {
  assert.deepEqual(errorOf(fileText({ songs: [], setlists: [] })), { code: 'empty' });
  assert.deepEqual(errorOf(fileText({ songs: [null, 1, 'x', song({ id: '' })], setlists: [{}] })), { code: 'empty' });
  assert.equal(read({ songs: [], setlists: [setlist()] }).ok, true);
  assert.equal(read({ songs: [song()], setlists: [] }).ok, true);
});

// Rule: a damaged song or setlist is left out and counted; the rest is imported.
test('damaged records are left out and counted', () => {
  const result = read({
    songs: [song(), song({ id: 's2', title: 7 }), 'x', song({ id: 's3', createdAt: 'yesterday' }), song({ id: 's4' })],
    setlists: [setlist({ songIds: 's1' }), setlist({ id: 'l2' }), []],
  });
  assert.equal(result.ok, true);
  assert.deepEqual(result.file.songs.map((s) => s.id), ['s1', 's4']);
  assert.deepEqual(result.file.setlists.map((l) => l.id), ['l2']);
  assert.deepEqual(result.file.damaged, { songs: 3, setlists: 2 });
});

// Rule: an id in the file twice — the first counts, the next ones are damaged. A
// damaged record does not claim its id.
test('a record whose id came earlier in the file is damaged', () => {
  const { records, damaged } = checkFileSongs([
    song({ title: 'First' }), song({ title: 'Second' }), song({ id: 's2', title: '' }), song({ id: 's2', title: 'Good' }), song({ title: 'Third' }),
  ]);
  assert.deepEqual(records.map((s) => [s.id, s.title]), [['s1', 'First'], ['s2', 'Good']]);
  assert.equal(damaged, 3);
  const result = read({ setlists: [setlist(), setlist({ name: 'Again' })] });
  assert.deepEqual(result.file.setlists.map((l) => l.name), ['Friday gig']);
  assert.equal(result.file.damaged.setlists, 1);
});

// Rule: the one-line fields are cleaned as the song form cleans them; a title empty
// after cleaning is damaged; the text is kept exactly as in the file.
test('a song of the file gets its one-line fields cleaned, its text unchanged', () => {
  const text = '  Am\r\n\tla\u0000 la  \n';
  const checked = checkFileSong(song({ title: '  Tichá\tnoc‮ ', artist: 'A\nB', key: ' G​ ', source: ' akordy.sk\r\n', text }));
  assert.deepEqual(
    [checked.title, checked.artist, checked.key, checked.source, checked.text],
    ['Tichá noc', 'A B', 'G', 'akordy.sk', text],
  );
  assert.equal(checkFileSong(song({ title: ' \t​\n ' })), null);
  assert.equal(checkFileSong(song({ title: '' })), null);
});

// Rule: after cleaning, the limits are those of a stored record (title 200 characters).
test('a song is checked against the limits after cleaning', () => {
  assert.equal(checkFileSong(song({ title: `  ${'x'.repeat(200)}  ` })).title.length, 200);
  assert.equal(checkFileSong(song({ title: 'x'.repeat(201) })), null);
  assert.equal(checkFileSong(song({ text: 'x'.repeat(50001) })), null);
});

// Rule (The Setlist file, T-095): the video is written after the source when the song
// has one; read back cleaned, as written otherwise, also when it is not a YouTube link
// (as in storage); an empty one means no video; a wrong type or a too long one is damage.
test('the video is written when the song has one and read back as written', () => {
  const video = 'https://youtu.be/dQw4w9WgXcQ?t=42';
  const data = JSON.parse(writeLibraryFile({ songs: [song({ source: 'akordy.sk', video }), song({ id: 's2' })], setlists: [] }, TIME));
  assert.deepEqual(Object.keys(data.songs[0]), ['id', 'title', 'artist', 'key', 'format', 'notation', 'text', 'source', 'video', 'createdAt', 'updatedAt']);
  assert.equal(data.songs[0].video, video);
  assert.equal('video' in data.songs[1], false);
  assert.equal(checkFileSong(song({ video: `  ${video}\r\n` })).video, video);
  assert.equal(checkFileSong(song({ video: 'not a link <b>x</b>' })).video, 'not a link <b>x</b>');
  assert.equal('video' in checkFileSong(song({ video: ' \t ' })), false);
  assert.equal('video' in checkFileSong(song()), false);
  for (const bad of [5, null, ['x'], 'x'.repeat(301)]) assert.equal(checkFileSong(song({ video: bad })), null, JSON.stringify(bad));
  const songs = [song({ video })];
  assert.deepEqual(readLibraryFile(writeLibraryFile({ songs, setlists: [] }, TIME)).file.songs, songs);
});

// Rules (The Setlist file and Checking the file, M203): the tags are written after the
// video when the song has any; read, they are cleaned as the form cleans them (empty
// and repeated dropped, sorted); more than 10 or one over 30 after cleaning is damage.
// A file without tags imports as songs without tags.
test('the tags are written when the song has any and cleaned when read', () => {
  const data = JSON.parse(writeLibraryFile({ songs: [song({ video: 'https://youtu.be/dQw4w9WgXcQ', tags: ['Christmas', 'folk'] }), song({ id: 's2' })], setlists: [] }, TIME));
  assert.deepEqual(Object.keys(data.songs[0]), ['id', 'title', 'artist', 'key', 'format', 'notation', 'text', 'video', 'tags', 'createdAt', 'updatedAt']);
  assert.deepEqual(data.songs[0].tags, ['Christmas', 'folk']);
  assert.equal('tags' in data.songs[1], false);
  assert.deepEqual(checkFileSong(song({ tags: ['  slow   dance ', 'Folk', 'folk', ' '] })).tags, ['Folk', 'slow dance']);
  assert.equal('tags' in checkFileSong(song({ tags: [' '] })), false);
  assert.equal('tags' in checkFileSong(song()), false);
  for (const bad of ['folk', [5], Array.from({ length: 11 }, (_, i) => `t${i}`), ['x'.repeat(31)]]) {
    assert.equal(checkFileSong(song({ tags: bad })), null, JSON.stringify(bad));
  }
  const songs = [song({ tags: ['Christmas', 'Slovak'] })];
  assert.deepEqual(readLibraryFile(writeLibraryFile({ songs, setlists: [] }, TIME)).file.songs, songs);
});

// "Source empty means no source": an empty source is not kept.
test('a source that is empty after cleaning means no source', () => {
  assert.equal('source' in checkFileSong(song({ source: '  \t ' })), false);
  assert.equal('source' in checkFileSong(song()), false);
  assert.equal(checkFileSong(song({ source: 5 })), null);
});

// Rule: fields the app does not know are ignored; a missing or unknown format or
// notation gets the fallback (plain, unknown).
test('unknown fields are dropped and a missing format or notation gets its fallback', () => {
  const checked = checkFileSong({ ...song({ format: 'abc', notation: undefined }), color: 'red', html: '<b>', __proto__: { polluted: true } });
  assert.deepEqual(Object.keys(checked).sort(), ['artist', 'createdAt', 'format', 'id', 'key', 'notation', 'text', 'title', 'updatedAt']);
  assert.equal(checked.format, 'plain');
  assert.equal(checked.notation, 'unknown');
  const fromJson = readLibraryFile('{"app":"setlist","jsonVersion":1,"songs":[{"__proto__":{"polluted":true},"id":"s1","title":"T","artist":"","key":"","text":"","createdAt":"2026-11-28T09:30:00.000Z","updatedAt":"2026-11-28T09:30:00.000Z","constructor":{"x":1}}],"setlists":[]}');
  assert.equal(fromJson.ok, true);
  assert.equal(Object.getPrototypeOf(fromJson.file.songs[0]), Object.prototype);
  assert.equal(fromJson.file.songs[0].polluted, undefined);
  assert.equal({}.polluted, undefined);
});

// Rule: a setlist's name is cleaned; it is checked on its ids as they are in the
// file — 501 ids, or an id twice, make it damaged; ids of songs not in the file stay.
test('a setlist of the file is cleaned and checked on its ids as in the file', () => {
  assert.equal(checkFileSetlist(setlist({ name: '  Friday\tgig​ ' })).name, 'Friday gig');
  assert.equal(checkFileSetlist(setlist({ name: ' ‮ ' })), null);
  assert.equal(checkFileSetlist(setlist({ name: 'x'.repeat(101) })), null);
  assert.deepEqual(checkFileSetlist(setlist({ songIds: ['not-in-file', 's1'] })).songIds, ['not-in-file', 's1']);
  assert.equal(checkFileSetlist(setlist({ songIds: ['s1', 's1'] })), null);
  assert.equal(checkFileSetlist(setlist({ songIds: Array.from({ length: 501 }, (_, i) => `s${i}`) })), null);
  assert.equal(checkFileSetlist(setlist({ songIds: [1] })), null);
  assert.equal(checkFileSetlist([setlist()]), null);
  assert.deepEqual(Object.keys(checkFileSetlist({ ...setlist(), color: 'red' })), ['id', 'name', 'songIds', 'createdAt', 'updatedAt']);
});

// Rule: a record of the file whose times leave no room for a later change is damaged;
// one at the end of the allowed times can still be changed and deleted.
test('a song or a setlist of the file added or changed after the year 2999 is damaged', () => {
  const last = '2999-12-31T23:59:59.999Z';
  for (const time of ['3000-01-01T00:00:00.000Z', '9999-12-31T23:59:59.999Z']) {
    for (const field of ['createdAt', 'updatedAt']) {
      assert.equal(checkFileSong(song({ [field]: time })), null, `song ${field} ${time}`);
      assert.equal(checkFileSetlist(setlist({ [field]: time })), null, `setlist ${field} ${time}`);
    }
  }
  assert.notEqual(checkFileSetlist(setlist({ updatedAt: last })), null);
  const kept = checkFileSong(song({ updatedAt: last }));
  const changed = changeTime(TIME, kept.updatedAt);
  assert.notEqual(validateSong({ ...kept, updatedAt: changed }), null);
  assert.notEqual(validateDeletionMark({ kind: 'song', id: kept.id, deletedAt: changed }), null);
});

// Rule: a song with an id no address can hold is damaged; the rest of the file is read.
test('a song of the file with an unusable id is left out and counted', () => {
  const result = read({ songs: [song({ id: 'a\uD800' }), song({ id: 'x'.repeat(101) }), song()] });
  assert.equal(result.ok, true);
  assert.deepEqual(result.file.songs.map(({ id }) => id), ['s1']);
  assert.equal(result.file.damaged.songs, 2);
});

// Rule (Security): a file is data from outside; attack strings are kept as written
// (the output escapes them), and nothing in the file runs.
test('attack strings in a file are read as plain data', () => {
  const songs = Object.entries(ATTACK_TEXTS).map(([format, text], index) => song({ id: index ? ATTACK_ID : 's1', ...ATTACK_FIELDS, format, text }));
  const result = read({ songs, setlists: [setlist({ id: ATTACK_ID, name: ATTACK_FIELDS.title, songIds: [ATTACK_ID, 's1'] })] });
  assert.equal(result.ok, true);
  assert.equal(result.file.songs.length, 2);
  for (const [index, checked] of result.file.songs.entries()) {
    assert.equal(checked.title, ATTACK_FIELDS.title);
    assert.equal(checked.artist, ATTACK_FIELDS.artist);
    assert.equal(checked.source, ATTACK_FIELDS.source);
    assert.equal(checked.text, Object.values(ATTACK_TEXTS)[index]);
  }
  assert.equal(result.file.setlists[0].name, ATTACK_FIELDS.title);
});

// Robustness: a malformed or hostile JSON text never throws, also when deeply nested.
test('malformed and hostile texts are refused without throwing', () => {
  const texts = [
    '{"app":"setlist","jsonVersion":1,"songs":[', '{"app":"setlist" "jsonVersion":1}', "{'app':'setlist'}",
    `${'['.repeat(100000)}${']'.repeat(100000)}`, '{"app":"setlist","jsonVersion":1,"songs":[],"setlists":[]}x',
    '\u0000', 'NaN', 'undefined', '{"app":"setlist","jsonVersion":Infinity,"songs":[],"setlists":[]}',
  ];
  for (const text of texts) assert.equal(readLibraryFile(text).ok, false, text.slice(0, 40));
});

// Rule (The Setlist file): every stored field is in the file, so a song with a source
// and a date of import, and a setlist with songs of the file, come back unchanged.
test('a song with a source and a date of import round-trips unchanged', () => {
  const songs = [song({ source: 'akordy.sk', importedAt: '2026-11-01', text: '  [Am]la\r\n\tla  \n' }), song({ id: 's2', title: 'Ž' })];
  const setlists = [setlist({ songIds: ['s2', 's1'] }), setlist({ id: 'l2', name: 'Empty', songIds: [] })];
  const result = readLibraryFile(writeLibraryFile({ songs, setlists }, TIME));
  assert.equal(result.ok, true);
  assert.deepEqual(result.file, { songs, setlists, damaged: { songs: 0, setlists: 0 } });
});

// Rules (The Setlist file and Checking the file, T-232): the private note is written after
// the tags only when the song has one, and cleaned when read; an empty one is no note.
test('the private note is written when the song has one and cleaned when read', () => {
  const data = JSON.parse(writeLibraryFile({ songs: [song({ tags: ['folk'], privateNote: 'capo 3\nslow' }), song({ id: 's2' })], setlists: [] }, TIME));
  assert.deepEqual(Object.keys(data.songs[0]).slice(-4), ['tags', 'privateNote', 'createdAt', 'updatedAt']);
  assert.equal(data.songs[0].privateNote, 'capo 3\nslow');
  assert.equal('privateNote' in data.songs[1], false);
  assert.equal(checkFileSong(song({ privateNote: ' capo 3\r\nslow\u202E ' })).privateNote, 'capo 3\nslow');
  assert.equal('privateNote' in checkFileSong(song({ privateNote: ' \n ' })), false);
  for (const bad of [1, null, ['a'], 'x'.repeat(1001)]) assert.equal(checkFileSong(song({ privateNote: bad })), null, JSON.stringify(bad));
});
