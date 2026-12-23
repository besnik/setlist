// The merge of a sync (product spec sync.md, "Merge" and "Conflicts"):
// domain/sync-merge.js joins this device's library with the cloud's, using the base.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mergeLibraries, validateBaseEntry } from '../../../app/src/domain/sync-merge.js';
import { SAMPLE_TIME } from '../../../app/src/domain/change-time.js';

const T0 = '2026-12-01T10:00:00.000Z';
const T1 = '2026-12-02T10:00:00.000Z';
const T2 = '2026-12-03T10:00:00.000Z';
const T3 = '2026-12-04T10:00:00.000Z';
const NOW = '2026-12-14T18:04:00.000Z';

const song = (id, changes = {}) => ({
  id, title: `Song ${id}`, artist: 'Band', key: 'Am', format: 'plain', notation: 'german', text: 'Am\nla la',
  createdAt: T0, updatedAt: T0, ...changes,
});
const setlist = (id, changes = {}) => ({ id, name: `List ${id}`, songIds: [], createdAt: T0, updatedAt: T0, ...changes });
const mark = (kind, id, deletedAt) => ({ kind, id, deletedAt });
const base = (kind, id, updatedAt) => ({ kind, id, updatedAt });

const library = ({ songs = [], setlists = [], deleted = [] } = {}) => ({ songs, setlists, deleted });
const device = ({ damaged = { songs: [], setlists: [] }, ...rest } = {}) => ({ ...library(rest), damaged });

let ids = 0;
const newId = () => `new-${(ids += 1)}`;
const merge = (input) => {
  ids = 0;
  return mergeLibraries({ base: [], now: NOW, newId, cloud: library(), ...input });
};
const resultOf = (input) => {
  const { conflicts, result } = merge(input);
  assert.ok(result, `expected no open conflicts, got ${conflicts.length}`);
  return result;
};

// Applies a result to the device and the cloud, as the run of Sync now saves it.
function apply(input, result) {
  const dev = input.device;
  const replace = (list, kind, puts) => {
    const marked = new Set(result.device.deleted.filter((m) => m.kind === kind).map((m) => m.id));
    const put = new Map(puts.map((record) => [record.id, record]));
    return [...list.filter((record) => !put.has(record.id) && !marked.has(record.id)), ...put.values()];
  };
  const putIds = new Set([...result.device.songs.map((r) => `song:${r.id}`), ...result.device.setlists.map((r) => `setlist:${r.id}`)]);
  const deleted = [
    ...dev.deleted.filter((m) => !putIds.has(`${m.kind}:${m.id}`) && !result.device.deleted.some((d) => d.kind === m.kind && d.id === m.id)),
    ...result.device.deleted,
  ];
  return {
    device: { songs: replace(dev.songs, 'song', result.device.songs), setlists: replace(dev.setlists, 'setlist', result.device.setlists), deleted, damaged: dev.damaged },
    cloud: result.cloud ?? input.cloud,
    base: result.base,
  };
}

// Syncs, saves the result, and syncs again: the second sync must change nothing.
function assertStable(input) {
  const result = resultOf(input);
  const next = apply(input, result);
  const again = resultOf(next);
  assert.deepEqual(again.device, { songs: [], setlists: [], deleted: [] }, 'a second sync writes nothing on the device');
  assert.equal(again.cloud, null, 'a second sync writes nothing in the cloud');
  assert.deepEqual([again.received, again.sent], [0, 0]);
  assert.deepEqual(sortBase(again.base), sortBase(result.base));
  return result;
}
const sortBase = (entries) => [...entries].sort((a, b) => `${a.kind}:${a.id}`.localeCompare(`${b.kind}:${b.id}`));
const baseTime = (result, kind, id) => result.base.find((entry) => entry.kind === kind && entry.id === id)?.updatedAt;

test('an empty device and no cloud file: an empty cloud file is written', () => {
  const result = resultOf({ device: device(), cloud: null });
  assert.deepEqual(result.cloud, library());
  assert.deepEqual(result.device, { songs: [], setlists: [], deleted: [] });
  assert.deepEqual([result.received, result.sent], [0, 0]);
});

test('a record on one side only reaches the other side', () => {
  const input = { device: device({ songs: [song('a')] }), cloud: library({ songs: [song('b')], setlists: [setlist('l')] }) };
  const result = assertStable(input);
  assert.deepEqual(result.device.songs, [song('b')]);
  assert.deepEqual(result.device.setlists, [setlist('l')]);
  assert.deepEqual(result.cloud.songs, [song('a'), song('b')]);
  assert.deepEqual([result.received, result.sent], [2, 1]);
  assert.deepEqual(sortBase(result.base), [base('setlist', 'l', T0), base('song', 'a', T0), base('song', 'b', T0)]);
});

test('nothing changed since the base: nothing is written', () => {
  const result = resultOf({ device: device({ songs: [song('a')] }), cloud: library({ songs: [song('a')] }), base: [base('song', 'a', T0)] });
  assert.equal(result.cloud, null);
  assert.deepEqual(result.device, { songs: [], setlists: [], deleted: [] });
});

test('changed only on this device: sent without a question', () => {
  const mine = song('a', { text: 'new', updatedAt: T1 });
  const input = { device: device({ songs: [mine] }), cloud: library({ songs: [song('a')] }), base: [base('song', 'a', T0)] };
  const result = assertStable(input);
  assert.deepEqual(result.cloud.songs, [mine]);
  assert.deepEqual(result.device.songs, []);
  assert.deepEqual([result.received, result.sent], [0, 1]);
  assert.equal(baseTime(result, 'song', 'a'), T1);
});

test('changed only in the cloud: received without a question', () => {
  const theirs = song('a', { text: 'new', updatedAt: T1 });
  const input = { device: device({ songs: [song('a')] }), cloud: library({ songs: [theirs] }), base: [base('song', 'a', T0)] };
  const result = assertStable(input);
  assert.deepEqual(result.device.songs, [theirs]);
  assert.equal(result.cloud, null);
  assert.deepEqual([result.received, result.sent], [1, 0]);
});

test('a cloud copy older than the base is not a cloud change: this device\'s version is sent again', () => {
  const mine = song('a', { text: 'synced', updatedAt: T1 });
  const stale = song('a', { text: 'old', updatedAt: T0 });
  const input = { device: device({ songs: [mine] }), cloud: library({ songs: [stale] }), base: [base('song', 'a', T1)] };
  const result = assertStable(input);
  assert.deepEqual(result.cloud.songs, [mine]);
  assert.deepEqual(result.device.songs, []);
});

test('an older cloud copy that lacks a record or a mark: this device\'s is sent again', () => {
  const input = {
    device: device({ songs: [song('a')], deleted: [mark('song', 'b', T1)] }),
    cloud: library(),
    base: [base('song', 'a', T0), base('song', 'b', T1)],
  };
  const result = assertStable(input);
  assert.deepEqual(result.cloud, library({ songs: [song('a')], deleted: [mark('song', 'b', T1)] }));
  assert.deepEqual(result.device, { songs: [], setlists: [], deleted: [] });
});

test('changed on both sides to the same content: no question, the later time is kept', () => {
  const mine = song('a', { text: 'same', updatedAt: T1 });
  const theirs = song('a', { text: 'same', updatedAt: T2 });
  const input = { device: device({ songs: [mine] }), cloud: library({ songs: [theirs] }), base: [base('song', 'a', T0)] };
  const { conflicts, result } = merge(input);
  assert.deepEqual(conflicts, []);
  assert.deepEqual(result.device.songs, [theirs]);
  assert.deepEqual([result.received, result.sent], [0, 0]);
  assertStable(input);
});

// M203: the tags are content of the song, as written (no merge per field).
test('a change of the tags on both sides is a conflict, the same tags are not', () => {
  const run = (mine, theirs) => merge({
    device: device({ songs: [song('a', { tags: mine, updatedAt: T1 })] }),
    cloud: library({ songs: [song('a', { tags: theirs, updatedAt: T2 })] }),
    base: [base('song', 'a', T0)],
  }).conflicts.length;
  assert.equal(run(['folk'], ['Christmas']), 1);
  assert.equal(run(['folk'], ['Folk']), 1);
  assert.equal(run(['folk'], undefined), 1);
  assert.equal(run(['Christmas', 'folk'], ['Christmas', 'folk']), 0);
});

test('changed on both sides with different content: a conflict, nothing to save before the choice', () => {
  const mine = song('a', { text: 'mine', updatedAt: T1 });
  const theirs = song('a', { text: 'theirs', updatedAt: T2 });
  const { conflicts, result } = merge({ device: device({ songs: [mine] }), cloud: library({ songs: [theirs] }), base: [base('song', 'a', T0)] });
  assert.equal(result, null);
  assert.deepEqual(conflicts, [{ key: 'song:a', kind: 'song', mine, cloud: theirs }]);
});

test('conflicts are listed songs first by title, then setlists by name', () => {
  const both = (make, id, changes) => [make(id, { ...changes, text: 'm', updatedAt: T1 }), make(id, { ...changes, text: 't', updatedAt: T2 })];
  const [s1, c1] = both(song, 'x', { title: 'Zebra' });
  const [s2, c2] = both(song, 'y', { title: 'ápple' });
  const l1 = setlist('p', { name: 'Gig B', songIds: ['x'], updatedAt: T1 });
  const k1 = setlist('p', { name: 'Gig B', songIds: ['y'], updatedAt: T2 });
  const l2 = setlist('q', { name: 'Gig A', songIds: ['x'], updatedAt: T1 });
  const k2 = setlist('q', { name: 'Gig A 2', songIds: ['x'], updatedAt: T2 });
  const { conflicts } = merge({ device: device({ songs: [s1, s2], setlists: [l1, l2] }), cloud: library({ songs: [c1, c2], setlists: [k1, k2] }) });
  assert.deepEqual(conflicts.map((conflict) => conflict.key), ['song:y', 'song:x', 'setlist:q', 'setlist:p']);
});

test('Keep the cloud\'s: the cloud\'s version replaces this device\'s', () => {
  const mine = song('a', { text: 'mine', updatedAt: T2 });
  const theirs = song('a', { text: 'theirs', updatedAt: T1 });
  const input = { device: device({ songs: [mine] }), cloud: library({ songs: [theirs] }), base: [base('song', 'a', T0)], choices: new Map([['song:a', 'keep-cloud']]) };
  const result = resultOf(input);
  assert.deepEqual(result.device.songs, [theirs]);
  assert.equal(result.cloud, null);
  assert.deepEqual([result.received, result.sent], [1, 0]);
  assertStable(input);
});

test('Keep mine: this device\'s version is sent with a change time later than both', () => {
  const mine = song('a', { text: 'mine', updatedAt: T1 });
  const theirs = song('a', { text: 'theirs', updatedAt: T3 });
  const input = { device: device({ songs: [mine] }), cloud: library({ songs: [theirs] }), base: [base('song', 'a', T0)], choices: new Map([['song:a', 'keep-mine']]) };
  const result = resultOf({ ...input, now: T2 });
  const kept = { ...mine, updatedAt: '2026-12-04T10:00:00.001Z' };
  assert.deepEqual(result.device.songs, [kept]);
  assert.deepEqual(result.cloud.songs, [kept]);
  assert.deepEqual([result.received, result.sent], [0, 1]);
  assert.equal(baseTime(result, 'song', 'a'), kept.updatedAt);
  assertStable(input);
});

test('Keep both: the cloud\'s version keeps the id, this device\'s is added with a new id and a number', () => {
  const mine = song('a', { title: 'Hey', text: 'mine', updatedAt: T1 });
  const theirs = song('a', { title: 'Hey', text: 'theirs', updatedAt: T2 });
  const other = song('b', { title: 'Hey (2)' });
  const list = setlist('l', { songIds: ['a'] });
  const input = {
    device: device({ songs: [mine, other], setlists: [list] }),
    cloud: library({ songs: [theirs, other], setlists: [list] }),
    base: [base('song', 'a', T0), base('song', 'b', T0), base('setlist', 'l', T0)],
    choices: new Map([['song:a', 'keep-both']]),
  };
  const result = resultOf(input);
  const copy = { ...mine, id: 'new-1', title: 'Hey (3)' };
  assert.deepEqual(result.device.songs, [theirs, copy]);
  assert.deepEqual(result.device.setlists, [], 'setlists keep pointing to the id, now the cloud\'s version');
  assert.deepEqual(result.cloud.songs, [theirs, other, copy]);
  assert.deepEqual([result.received, result.sent], [1, 1]);
  assertStable(input);
});

test('Keep both of a setlist: this device\'s setlist is added with " (2)" after its name', () => {
  const mine = setlist('l', { name: 'Gig', songIds: ['a'], updatedAt: T1 });
  const theirs = setlist('l', { name: 'Gig', songIds: [], updatedAt: T2 });
  const input = { device: device({ songs: [song('a')], setlists: [mine] }), cloud: library({ songs: [song('a')], setlists: [theirs] }), choices: new Map([['setlist:l', 'keep-both']]) };
  const result = assertStable(input);
  assert.deepEqual(result.device.setlists, [theirs, { ...mine, id: 'new-1', name: 'Gig (2)' }]);
});

test('a choice is needed for every conflict; choices for other keys are ignored', () => {
  const pair = (id) => [song(id, { text: 'm', updatedAt: T1 }), song(id, { text: 't', updatedAt: T2 })];
  const [ma, ca] = pair('a');
  const [mb, cb] = pair('b');
  const input = { device: device({ songs: [ma, mb] }), cloud: library({ songs: [ca, cb] }), base: [base('song', 'a', T0), base('song', 'b', T0)] };
  assert.equal(merge({ ...input, choices: new Map([['song:a', 'keep-mine'], ['song:z', 'keep-mine']]) }).result, null);
  assert.equal(merge({ ...input, choices: new Map([['song:a', 'keep-mine'], ['song:b', 'nonsense']]) }).result, null);
  const done = merge({ ...input, choices: new Map([['song:a', 'keep-mine'], ['song:b', 'keep-cloud']]) });
  assert.equal(done.conflicts.length, 2);
  assert.ok(done.result);
});

test('deleted on one side and unchanged on the other: deleted on both', () => {
  const input = { device: device({ songs: [song('a')] }), cloud: library({ deleted: [mark('song', 'a', T1)] }), base: [base('song', 'a', T0)] };
  const result = assertStable(input);
  assert.deepEqual(result.device.deleted, [mark('song', 'a', T1)]);
  assert.equal(result.cloud, null);
  assert.deepEqual([result.received, result.sent], [1, 0]);
  assert.equal(baseTime(result, 'song', 'a'), T1);

  const sent = assertStable({ device: device({ deleted: [mark('song', 'a', T1)] }), cloud: library({ songs: [song('a')] }), base: [base('song', 'a', T0)] });
  assert.deepEqual(sent.cloud.deleted, [mark('song', 'a', T1)]);
  assert.deepEqual(sent.cloud.songs, []);
});

test('deleted on one side and changed on the other: the change wins, no question', () => {
  const changed = song('a', { text: 'new', updatedAt: T1 });
  const input = { device: device({ songs: [changed] }), cloud: library({ deleted: [mark('song', 'a', T2)] }), base: [base('song', 'a', T0)] };
  const result = assertStable(input);
  assert.deepEqual(result.cloud.songs, [changed]);
  assert.deepEqual(result.cloud.deleted, []);

  const back = assertStable({ device: device({ deleted: [mark('song', 'a', T2)] }), cloud: library({ songs: [changed] }), base: [base('song', 'a', T0)] });
  assert.deepEqual(back.device.songs, [changed]);
});

test('a mark for a record a side never had is written there but not counted as a change', () => {
  const result = assertStable({ device: device({ deleted: [mark('song', 'y', T1)] }), cloud: library({ deleted: [mark('song', 'x', T1)] }) });
  assert.deepEqual(result.device.deleted, [mark('song', 'x', T1)]);
  assert.deepEqual(result.cloud.deleted, [mark('song', 'x', T1), mark('song', 'y', T1)]);
  assert.deepEqual([result.received, result.sent], [0, 0]);
});

test('deleted on both sides: stays deleted, at the later time', () => {
  const input = { device: device({ deleted: [mark('song', 'a', T1)] }), cloud: library({ deleted: [mark('song', 'a', T2)] }), base: [base('song', 'a', T0)] };
  const result = assertStable(input);
  assert.deepEqual(result.device.deleted, [mark('song', 'a', T2)]);
  assert.deepEqual([result.received, result.sent], [0, 0]);
});

test('first sync: the same id with different content is a conflict', () => {
  const { conflicts } = merge({ device: device({ songs: [song('a', { text: 'm' })] }), cloud: library({ songs: [song('a', { text: 't' })] }) });
  assert.deepEqual(conflicts.map((conflict) => conflict.key), ['song:a']);
});

test('first sync: an untouched sample takes the other side\'s version without a question', () => {
  const sample = song('s', { createdAt: SAMPLE_TIME, updatedAt: SAMPLE_TIME });
  const edited = song('s', { text: 'edited', createdAt: SAMPLE_TIME, updatedAt: T1 });
  const received = assertStable({ device: device({ songs: [sample] }), cloud: library({ songs: [edited] }) });
  assert.deepEqual(received.device.songs, [edited]);
  const sent = assertStable({ device: device({ songs: [edited] }), cloud: library({ songs: [sample] }) });
  assert.deepEqual(sent.cloud.songs, [edited]);
});

test('first sync: a sample deleted on another device stays deleted', () => {
  const sample = song('s', { createdAt: SAMPLE_TIME, updatedAt: SAMPLE_TIME });
  const result = assertStable({ device: device({ songs: [sample] }), cloud: library({ deleted: [mark('song', 's', T1)] }) });
  assert.deepEqual(result.device.deleted, [mark('song', 's', T1)]);
});

test('first sync: a deletion mark wins over a record changed before the delete; a record changed after it wins', () => {
  const before = assertStable({ device: device({ songs: [song('a', { updatedAt: T1 })] }), cloud: library({ deleted: [mark('song', 'a', T2)] }) });
  assert.deepEqual(before.device.deleted, [mark('song', 'a', T2)]);
  const after = assertStable({ device: device({ songs: [song('a', { updatedAt: T3 })] }), cloud: library({ deleted: [mark('song', 'a', T2)] }) });
  assert.deepEqual(after.cloud.songs, [song('a', { updatedAt: T3 })]);
  assert.deepEqual(after.cloud.deleted, []);
});

test('deleted songs are taken out of every setlist, which is not a change of the setlist', () => {
  const mine = setlist('l', { songIds: ['a', 'b', 'gone'] });
  const theirs = setlist('l', { songIds: ['a', 'b', 'gone'] });
  const input = {
    device: device({ songs: [song('a'), song('b')], setlists: [mine] }),
    cloud: library({ songs: [song('b')], setlists: [theirs], deleted: [mark('song', 'a', T1)] }),
    base: [base('song', 'a', T0), base('song', 'b', T0), base('setlist', 'l', T0)],
  };
  const result = assertStable(input);
  const cleaned = setlist('l', { songIds: ['b', 'gone'] });
  assert.deepEqual(result.device.setlists, [cleaned], 'a song id of no song on either side stays');
  assert.deepEqual(result.cloud.setlists, [cleaned]);
  assert.deepEqual([result.received, result.sent], [1, 0], 'only the song counts');
});

test('a setlist that differs only by a deleted song is not a conflict', () => {
  const mine = setlist('l', { songIds: ['b'], updatedAt: T1 });
  const theirs = setlist('l', { songIds: ['a', 'b'], updatedAt: T2 });
  const input = {
    device: device({ songs: [song('b')], setlists: [mine], deleted: [mark('song', 'a', T1)] }),
    cloud: library({ songs: [song('a'), song('b')], setlists: [theirs] }),
    base: [base('song', 'a', T0), base('song', 'b', T0), base('setlist', 'l', T0)],
  };
  const { conflicts } = merge(input);
  assert.deepEqual(conflicts, []);
  assertStable(input);
});

test('a damaged record on this device is never overwritten; the cloud keeps its entry', () => {
  const theirs = song('d', { text: 'cloud' });
  const input = {
    device: device({ songs: [song('a')], damaged: { songs: ['d'], setlists: ['x'] } }),
    cloud: library({ songs: [theirs], deleted: [mark('setlist', 'x', T1)] }),
    base: [base('song', 'd', T0), base('song', 'a', T0)],
  };
  const result = assertStable(input);
  assert.deepEqual(result.device, { songs: [], setlists: [], deleted: [] });
  assert.deepEqual(result.cloud.songs, [song('a'), theirs]);
  assert.deepEqual(result.cloud.deleted, [mark('setlist', 'x', T1)]);
  assert.equal(baseTime(result, 'song', 'd'), T0, 'its remembered time does not change');
  assert.equal(baseTime(result, 'setlist', 'x'), undefined);
});

test('a song and a setlist with the same id are separate entries', () => {
  const result = assertStable({ device: device({ songs: [song('x')], deleted: [mark('setlist', 'x', T1)] }), cloud: library({ setlists: [setlist('x')] }) });
  assert.deepEqual(result.cloud.songs, [song('x')]);
  assert.deepEqual(result.device.deleted, [], 'the mark is later than the cloud\'s setlist');
  assert.deepEqual(result.cloud.deleted, [mark('setlist', 'x', T1)]);
});

test('a larger mix syncs and a second sync changes nothing', () => {
  const input = {
    device: device({
      songs: [song('a', { text: 'mine', updatedAt: T2 }), song('b'), song('c', { updatedAt: T1 }), song('n')],
      setlists: [setlist('l', { songIds: ['a', 'b', 'c', 'e'] })],
      deleted: [mark('song', 'e', T1)],
    }),
    cloud: library({
      songs: [song('a', { text: 'theirs', updatedAt: T3 }), song('b', { updatedAt: T2 }), song('e'), song('m')],
      setlists: [setlist('l', { songIds: ['a', 'b', 'c', 'e'] }), setlist('k')],
      deleted: [mark('song', 'c', T2)],
    }),
    base: [base('song', 'a', T0), base('song', 'b', T0), base('song', 'c', T0), base('song', 'e', T0), base('setlist', 'l', T0)],
    choices: new Map([['song:a', 'keep-both']]),
  };
  const result = assertStable(input);
  assert.deepEqual(sortBase(result.base).map((entry) => `${entry.kind}:${entry.id}`), [
    'setlist:k', 'setlist:l', 'song:a', 'song:b', 'song:c', 'song:e', 'song:m', 'song:n', 'song:new-1',
  ]);
  // c changed on this device before the cloud's delete, with a base: the change wins.
  assert.ok(result.cloud.songs.some((record) => record.id === 'c'));
  assert.deepEqual(result.cloud.setlists.find((record) => record.id === 'l').songIds, ['a', 'b', 'c']);
});

// The base read from storage is checked: an entry that cannot be used is left out.
test('a base entry is checked', () => {
  assert.deepEqual(validateBaseEntry(base('song', 'a', T1)), base('song', 'a', T1));
  for (const bad of [null, 'x', [], base('tag', 'a', T1), base('song', '', T1), base('song', 'a', 'yesterday'), { kind: 'song', id: 'a' }]) {
    assert.equal(validateBaseEntry(bad), null, JSON.stringify(bad));
  }
});

// T-232: the private note is content of the song; a removed one is a change too.
test('a private note removed on one side reaches the other, two different ones are a conflict', () => {
  const run = (mine, theirs) => merge({ device: device({ songs: [mine] }), cloud: library({ songs: [theirs] }), base: [base('song', 'a', T0)] });
  const removed = run(song('a', { privateNote: 'capo 3' }), song('a', { updatedAt: T2 }));
  assert.equal(removed.result.device.songs.length, 1);
  assert.equal('privateNote' in removed.result.device.songs[0], false);
  assert.equal(run(song('a', { privateNote: 'capo 3', updatedAt: T1 }), song('a', { privateNote: 'capo 2', updatedAt: T2 })).conflicts.length, 1);
});
