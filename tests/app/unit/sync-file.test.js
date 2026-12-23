// The sync file (product spec sync.md, "Notes for Design / Engineering"; ADRs P-0010
// and P-0014): a Setlist file of version 1 with `syncVersion` and the deletion marks,
// written and read by domain/sync-file.js.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SYNC_VERSION, readSyncFile, writeSyncFile } from '../../../app/src/domain/sync-file.js';
import { readLibraryFile } from '../../../app/src/domain/library-file.js';
import { validateSong } from '../../../app/src/domain/song-fields.js';
import { validateSetlist } from '../../../app/src/domain/setlists.js';
import { ATTACK_FIELDS, ATTACK_ID, ATTACK_TEXTS } from '../attack-strings.js';

const TIME = '2026-12-14T18:04:00.000Z';
const song = (changes = {}) => ({
  id: 's1', title: 'Song', artist: 'Band', key: 'Am', format: 'plain', notation: 'german', text: 'Am\nla la',
  createdAt: '2026-11-28T09:30:00.000Z', updatedAt: '2026-12-02T18:00:00.000Z', ...changes,
});
const setlist = (changes = {}) => ({
  id: 'l1', name: 'Friday gig', songIds: ['s1'], createdAt: '2026-11-28T09:30:00.000Z', updatedAt: '2026-12-02T18:00:00.000Z', ...changes,
});
const mark = (changes = {}) => ({ kind: 'song', id: 's9', deletedAt: '2026-12-03T08:00:00.000Z', ...changes });
const fullSong = song({ transpose: 2, source: 'akordy.sk', video: 'https://youtu.be/abcdefghijk', tags: ['Christmas', 'folk'], privateNote: 'capo 3\nslow', importedAt: '2026-11-01' });
const fileText = (changes = {}) => JSON.stringify({
  app: 'setlist', jsonVersion: 1, syncVersion: 1, exportedAt: TIME, songs: [song()], setlists: [setlist()], deleted: [mark()], ...changes,
});
const errorOf = (text) => {
  const result = readSyncFile(text);
  assert.equal(result.ok, false, 'expected an error');
  return result.ok ? null : result.error.code;
};

// The pin (T-139): sync writes the cloud file back, so a field this app does not know
// would be lost. These lists are the fields of syncVersion 1. Given this test fails
// because a song, a setlist or a deletion mark got a new field (in validateSong,
// validateSetlist or the database) — or when a field gets a new allowed value (a new
// format or notation), which this test cannot see — raise SYNC_VERSION in sync-file.js, write the
// field, and add the new lists here — never just edit the version 1 lists.
const FIELDS = {
  1: {
    song: ['id', 'title', 'artist', 'key', 'format', 'notation', 'transpose', 'text', 'source', 'video', 'importedAt', 'createdAt', 'updatedAt'],
    setlist: ['id', 'name', 'songIds', 'createdAt', 'updatedAt'],
    mark: ['kind', 'id', 'deletedAt'],
  },
  // M203: the song's tags.
  2: {
    song: ['id', 'title', 'artist', 'key', 'format', 'notation', 'transpose', 'text', 'source', 'video', 'tags', 'importedAt', 'createdAt', 'updatedAt'],
    setlist: ['id', 'name', 'songIds', 'createdAt', 'updatedAt'],
    mark: ['kind', 'id', 'deletedAt'],
  },
  // T-232: the song's private note.
  3: {
    song: ['id', 'title', 'artist', 'key', 'format', 'notation', 'transpose', 'text', 'source', 'video', 'tags', 'privateNote', 'importedAt', 'createdAt', 'updatedAt'],
    setlist: ['id', 'name', 'songIds', 'createdAt', 'updatedAt'],
    mark: ['kind', 'id', 'deletedAt'],
  },
};

test('the record fields are pinned to the sync version', () => {
  const fields = FIELDS[SYNC_VERSION];
  assert.ok(fields, `no pinned field lists for syncVersion ${SYNC_VERSION}`);
  const data = JSON.parse(writeSyncFile({ songs: [fullSong], setlists: [setlist()], deleted: [mark()] }, TIME));
  assert.deepEqual(Object.keys(data.songs[0]), fields.song);
  assert.deepEqual(Object.keys(data.setlists[0]), fields.setlist);
  assert.deepEqual(Object.keys(data.deleted[0]), fields.mark);
  // The stored records have no other fields: a new one in the checks of storage fails here.
  assert.deepEqual(Object.keys(validateSong(fullSong)).sort(), [...fields.song].sort());
  assert.deepEqual(Object.keys(validateSetlist(setlist())).sort(), [...fields.setlist].sort());
});

// Every later version of the app reads syncVersion 1 files. This file is fixed; never
// change it — add a new file for a new version.
test('a fixed syncVersion 1 file is read with all its fields', () => {
  const text = readFileSync(new URL('./fixtures/sync-file-v1.json', import.meta.url), 'utf8');
  const result = readSyncFile(text);
  assert.equal(result.ok, true);
  const { songs, setlists, deleted } = result.library;
  assert.deepEqual(songs[0], {
    id: '3f2a91c4-0000-4000-8000-000000000001', title: 'Tichá noc', artist: 'Franz X. Gruber', key: 'G',
    text: '{start_of_verse}\n[G]Tichá noc, [D]svätá [G]noc\n{end_of_verse}', format: 'chordpro', notation: 'german', transpose: 2,
    source: 'akordy.sk', video: 'https://www.youtube.com/watch?v=abcdefghijk', importedAt: '2026-11-01',
    createdAt: '2026-11-28T09:30:00.000Z', updatedAt: '2026-11-29T10:00:00.000Z',
  });
  assert.equal(songs[1].title, 'Amazing Grace');
  assert.equal(setlists.length, 1);
  assert.deepEqual(deleted, [
    { kind: 'song', id: '3f2a91c4-0000-4000-8000-000000000003', deletedAt: '2026-12-01T08:00:00.000Z' },
    { kind: 'setlist', id: '7c1d0e2b-0000-4000-8000-000000000002', deletedAt: '2026-12-02T08:00:00.000Z' },
  ]);
});

// M203: a syncVersion 2 file carries the songs' tags; this file is fixed too.
test('a fixed syncVersion 2 file is read with the tags of its songs', () => {
  const text = readFileSync(new URL('./fixtures/sync-file-v2.json', import.meta.url), 'utf8');
  const result = readSyncFile(text);
  assert.equal(result.ok, true);
  const [first, second] = result.library.songs;
  assert.deepEqual(first.tags, ['Christmas', 'Slovak']);
  assert.equal(second.tags, undefined);
  assert.equal(JSON.parse(writeSyncFile(result.library, TIME)).songs[0].tags.join(), 'Christmas,Slovak');
});

// T-232: a syncVersion 3 file carries the private notes; this file is fixed too.
test('a fixed syncVersion 3 file is read with the private notes of its songs', () => {
  const text = readFileSync(new URL('./fixtures/sync-file-v3.json', import.meta.url), 'utf8');
  const result = readSyncFile(text);
  assert.equal(result.ok, true);
  const [first, second] = result.library.songs;
  assert.equal(first.privateNote, 'Capo 3\nslower intro');
  assert.equal(second.privateNote, undefined);
  assert.equal(JSON.parse(writeSyncFile(result.library, TIME)).songs[0].privateNote, 'Capo 3\nslower intro');
});

test('writeSyncFile writes a Setlist file with the sync version and the marks', () => {
  const data = JSON.parse(writeSyncFile({ songs: [{ ...song(), extra: 'no' }], setlists: [{ ...setlist(), extra: 'no' }], deleted: [{ ...mark(), extra: 'no' }] }, TIME));
  assert.deepEqual(Object.keys(data), ['app', 'jsonVersion', 'syncVersion', 'exportedAt', 'songs', 'setlists', 'deleted']);
  assert.equal(data.app, 'setlist');
  assert.equal(data.jsonVersion, 1);
  assert.equal(data.syncVersion, SYNC_VERSION);
  assert.equal(data.exportedAt, TIME);
  assert.deepEqual(data.songs, [song()]);
  assert.deepEqual(data.setlists, [setlist()]);
  assert.deepEqual(data.deleted, [mark()]);
});

test('a written file is read back unchanged, also an empty library', () => {
  const library = {
    songs: [fullSong, song({ id: 's2', title: 'Other' })],
    setlists: [setlist(), setlist({ id: 'l2', songIds: [] })],
    deleted: [mark(), mark({ kind: 'setlist', id: 'l9' })],
  };
  assert.deepEqual(readSyncFile(writeSyncFile(library, TIME)), { ok: true, library });
  const empty = { songs: [], setlists: [], deleted: [] };
  assert.deepEqual(readSyncFile(writeSyncFile(empty, TIME)), { ok: true, library: empty });
});

// sync.md, "Other features with sync": the import reads a sync file as any Setlist
// file and ignores its deletion marks.
test('the import reads a sync file and ignores the marks', () => {
  const result = readLibraryFile(writeSyncFile({ songs: [song()], setlists: [setlist()], deleted: [mark()] }, TIME));
  assert.equal(result.ok, true);
  assert.deepEqual(result.file.songs, [song()]);
  assert.deepEqual(result.file.setlists, [setlist()]);
  assert.equal('deleted' in result.file, false);
});

// sync.md, "Sync now": a file of a newer app version is refused, nothing is written.
test('a newer syncVersion or jsonVersion is refused before the lists are looked at', () => {
  assert.equal(errorOf(fileText({ syncVersion: SYNC_VERSION + 1, songs: 'renamed' })), 'newer-version');
  assert.equal(errorOf(fileText({ jsonVersion: 2, deleted: undefined })), 'newer-version');
});

// sync.md, "Sync now": a file that cannot be read is damaged; it is not overwritten.
test('a file that is not a sync file is damaged', () => {
  for (const text of ['', 'not json', 'null', '[]', '"setlist"', '{}']) assert.equal(errorOf(text), 'damaged', text);
  assert.equal(errorOf(fileText({ app: 'other' })), 'damaged');
  for (const version of [undefined, 0, -1, 1.5, '1', null]) {
    assert.equal(errorOf(fileText({ syncVersion: version })), 'damaged', `syncVersion ${version}`);
    assert.equal(errorOf(fileText({ jsonVersion: version })), 'damaged', `jsonVersion ${version}`);
  }
  for (const list of ['songs', 'setlists', 'deleted']) {
    assert.equal(errorOf(fileText({ [list]: undefined })), 'damaged', list);
    assert.equal(errorOf(fileText({ [list]: {} })), 'damaged', list);
  }
});

test('a byte order mark at the start is ignored', () => {
  assert.equal(readSyncFile(`﻿${fileText()}`).ok, true);
});

// Sync writes the file back: a record it left out would be lost in the cloud, so one
// record it cannot use makes the whole file damaged.
test('one record or mark that cannot be used makes the file damaged', () => {
  assert.equal(errorOf(fileText({ songs: [song(), song({ id: 's2', title: 42 })] })), 'damaged');
  assert.equal(errorOf(fileText({ songs: [song({ updatedAt: 'yesterday' })] })), 'damaged');
  assert.equal(errorOf(fileText({ setlists: [setlist({ songIds: ['s1', 's1'] })] })), 'damaged');
  assert.equal(errorOf(fileText({ setlists: [null] })), 'damaged');
  for (const bad of [null, 'mark', mark({ kind: 'video' }), mark({ id: '' }), mark({ id: 7 }), mark({ id: 'x'.repeat(101) }), mark({ id: 'a\uD800' }), mark({ deletedAt: '2026-12-03' }), mark({ deletedAt: undefined })]) {
    assert.equal(errorOf(fileText({ deleted: [bad] })), 'damaged', JSON.stringify(bad));
  }
});

// An id is a record or a mark, never both (sync.md, "Merge"); song and setlist ids are separate.
test('an id twice in its kind is damaged; the same id in another kind is not', () => {
  assert.equal(errorOf(fileText({ songs: [song(), song({ title: 'Again' })] })), 'damaged');
  assert.equal(errorOf(fileText({ setlists: [setlist(), setlist()] })), 'damaged');
  assert.equal(errorOf(fileText({ deleted: [mark(), mark()] })), 'damaged');
  assert.equal(errorOf(fileText({ deleted: [mark({ id: 's1' })] })), 'damaged');
  assert.equal(errorOf(fileText({ deleted: [mark({ kind: 'setlist', id: 'l1' })] })), 'damaged');
  const shared = readSyncFile(fileText({ setlists: [setlist({ id: 's1' })], deleted: [mark({ kind: 'setlist', id: 'l1' })] }));
  assert.equal(shared.ok, true);
});

test('a setlist may name songs that are not in the file', () => {
  const result = readSyncFile(fileText({ setlists: [setlist({ songIds: ['s1', 'gone', 's9'] })] }));
  assert.equal(result.ok, true);
  assert.deepEqual(result.library.setlists[0].songIds, ['s1', 'gone', 's9']);
});

test('unknown fields of the file and the records are ignored', () => {
  const result = readSyncFile(fileText({ future: true, songs: [{ ...song(), extra: 1 }], deleted: [{ ...mark(), extra: 1 }] }));
  assert.equal(result.ok, true);
  assert.deepEqual(result.library.songs, [song()]);
  assert.deepEqual(result.library.deleted, [mark()]);
});

test('attack strings are read as plain data and malformed texts never throw', () => {
  const songs = Object.entries(ATTACK_TEXTS).map(([format, text], index) => song({ id: index ? ATTACK_ID : 's1', ...ATTACK_FIELDS, format, text }));
  const library = { songs, setlists: [setlist({ id: ATTACK_ID, name: ATTACK_FIELDS.title, songIds: [ATTACK_ID] })], deleted: [mark({ id: ATTACK_ID })] };
  // Written and read back: a song and a mark of the song with the same id clash.
  assert.equal(errorOf(writeSyncFile(library, TIME)), 'damaged', 'a song id and a mark id clash');
  library.deleted = [mark({ kind: 'setlist', id: `${ATTACK_ID}2` })];
  assert.deepEqual(readSyncFile(writeSyncFile(library, TIME)), { ok: true, library });
  for (const text of ['{"app":"setlist"', '{"__proto__":{"app":"setlist"}}', '{"app":"setlist","jsonVersion":1,"syncVersion":1,"songs":[{"__proto__":null}],"setlists":[],"deleted":[]}']) {
    assert.doesNotThrow(() => readSyncFile(text));
    assert.equal(errorOf(text), 'damaged', text);
  }
});
