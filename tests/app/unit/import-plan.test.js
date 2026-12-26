// The import plan (product spec import-export.md, "Is it the same song?", "Keep both",
// "Replace mine", "Skip", "Setlists of the file"): matching a checked file with the
// device's data and the records to write (domain/import-plan.js).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { IMPORT_CHOICES, numberedName, planImport } from '../../../app/src/domain/import-plan.js';
import { validateSong } from '../../../app/src/domain/song-fields.js';
import { validateSetlist } from '../../../app/src/domain/setlists.js';

const FILE_TIME = '2026-11-20T10:00:00.000Z';
const DEVICE_TIME = '2026-11-25T10:00:00.000Z';
const NOW = '2026-11-30T18:00:00.000Z';

const song = (id, changes = {}) => ({
  id, title: `Song ${id}`, artist: 'Band', key: 'Am', format: 'plain', notation: 'german', text: 'Am\nla la',
  createdAt: FILE_TIME, updatedAt: FILE_TIME, ...changes,
});
const deviceSong = (id, changes = {}) => song(id, { createdAt: DEVICE_TIME, updatedAt: DEVICE_TIME, ...changes });
const setlist = (id, songIds, changes = {}) => ({ id, name: `Gig ${id}`, songIds, createdAt: FILE_TIME, updatedAt: FILE_TIME, ...changes });
const deviceSetlist = (id, songIds, changes = {}) => setlist(id, songIds, { createdAt: DEVICE_TIME, updatedAt: DEVICE_TIME, ...changes });

/**
 * Plans an import; new ids are 'new-1', 'new-2', … in the order they are asked for.
 * The stored keys are the ids of the device's records plus `damaged` ones.
 */
function plan({ songs = [], setlists = [], damaged = { songs: 0, setlists: 0 } }, device = {}, choice = 'skip') {
  let count = 0;
  const deviceSongs = device.songs ?? [];
  const deviceSetlists = device.setlists ?? [];
  return planImport({
    file: { songs, setlists, damaged },
    device: {
      songs: deviceSongs,
      setlists: deviceSetlists,
      songKeys: [...deviceSongs.map((s) => s.id), ...(device.damagedSongIds ?? [])],
      setlistKeys: [...deviceSetlists.map((s) => s.id), ...(device.damagedSetlistIds ?? [])],
    },
    choice,
    now: NOW,
    newId: () => `new-${(count += 1)}`,
  });
}
const counts = (songs, setlists) => ({ songs, setlists });

// Case A: the same id and the same content — skipped as already there.
test('a song with the same id and the same content is already there', () => {
  const result = plan({ songs: [song('s1')] }, { songs: [deviceSong('s1')] });
  assert.deepEqual(result.writes, { songs: [], setlists: [] });
  assert.deepEqual(result.result.already, counts(1, 0));
  assert.deepEqual(result.conflicts, []);
});

// Same content: spaces around the text and the kind of line breaks do not count; the
// source, the dates and the id do not count.
test('the same content ignores spaces around the text, line breaks, source and dates', () => {
  const file = song('s1', { text: '\n  Am\r\nla la \r\n', source: 'akordy.sk', importedAt: '2026-11-01' });
  const result = plan({ songs: [file, song('s2', { text: 'Am\rla la' })] }, { songs: [deviceSong('s1'), deviceSong('x', { title: 'Song s2' })] });
  assert.deepEqual(result.result.already, counts(2, 0));
  assert.deepEqual(result.writes.songs, []);
});

// Same content: letter case and accents count, and so do the key, format and notation.
test('a different letter case, accent, key, format or notation is other content', () => {
  for (const changes of [{ text: 'am\nla la' }, { title: 'Sóng s1' }, { key: 'G' }, { format: 'chordpro' }, { notation: 'unknown' }]) {
    const result = plan({ songs: [song('s1', changes)] }, { songs: [deviceSong('s1')] });
    assert.equal(result.summary.songs.differ, 1, JSON.stringify(changes));
  }
});

// Same content (T-098): the transposition counts, a missing one is 0, also for a song
// with the notation `unknown`, which keeps it unused.
test('the transposition counts in the same content; a missing one is 0', () => {
  assert.equal(plan({ songs: [song('s1', { transpose: 2 })] }, { songs: [deviceSong('s1')] }).summary.songs.differ, 1);
  assert.equal(plan({ songs: [song('s1', { transpose: 2 })] }, { songs: [deviceSong('s1', { transpose: -10 })] }).summary.songs.differ, 1);
  assert.deepEqual(plan({ songs: [song('s1', { transpose: 2 })] }, { songs: [deviceSong('s1', { transpose: 2 })] }).result.already, counts(1, 0));
  const unknown = { notation: 'unknown', transpose: 3 };
  assert.equal(plan({ songs: [song('s1', unknown)] }, { songs: [deviceSong('s1', { notation: 'unknown' })] }).summary.songs.differ, 1);
});

// Same content (T-095): the video counts, as written; a missing one is empty.
test('the video counts in the same content; a missing one is empty', () => {
  const video = 'https://youtu.be/dQw4w9WgXcQ';
  assert.equal(plan({ songs: [song('s1', { video })] }, { songs: [deviceSong('s1')] }).summary.songs.differ, 1);
  assert.equal(plan({ songs: [song('s1')] }, { songs: [deviceSong('s1', { video })] }).summary.songs.differ, 1);
  assert.equal(plan({ songs: [song('s1', { video })] }, { songs: [deviceSong('s1', { video: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' })] }).summary.songs.differ, 1);
  assert.deepEqual(plan({ songs: [song('s1', { video })] }, { songs: [deviceSong('s1', { video })] }).result.already, counts(1, 0));
  assert.deepEqual(plan({ songs: [song('s1', { video })] }, { songs: [deviceSong('mine', { title: 'Song s1', video })] }).result.already, counts(1, 0));
});

// Replace mine (T-095): your song takes the video of the file, also none.
test('Replace mine takes the video from the file', () => {
  const video = 'https://youtu.be/dQw4w9WgXcQ';
  const taken = plan({ songs: [song('s1', { video })] }, { songs: [deviceSong('s1')] }, 'replace');
  assert.equal(taken.writes.songs[0].video, video);
  const dropped = plan({ songs: [song('s1')] }, { songs: [deviceSong('s1', { video })] }, 'replace');
  assert.equal('video' in dropped.writes.songs[0], false);
  const kept = plan({ songs: [song('s1', { video })] }, { songs: [deviceSong('s1')] }, 'keep-both');
  assert.equal(kept.writes.songs[0].video, video);
});

// Same content (M203): the tags count, as written (a spelling is the user's content);
// none is an empty list.
test('the tags count in the same content; none is an empty list', () => {
  assert.equal(plan({ songs: [song('s1', { tags: ['folk'] })] }, { songs: [deviceSong('s1')] }).summary.songs.differ, 1);
  assert.equal(plan({ songs: [song('s1')] }, { songs: [deviceSong('s1', { tags: ['folk'] })] }).summary.songs.differ, 1);
  assert.equal(plan({ songs: [song('s1', { tags: ['Folk'] })] }, { songs: [deviceSong('s1', { tags: ['folk'] })] }).summary.songs.differ, 1);
  assert.deepEqual(plan({ songs: [song('s1', { tags: ['a', 'folk'] })] }, { songs: [deviceSong('s1', { tags: ['a', 'folk'] })] }).result.already, counts(1, 0));
  assert.deepEqual(plan({ songs: [song('s1', { tags: ['folk'] })] }, { songs: [deviceSong('mine', { title: 'Song s1', tags: ['folk'] })] }).result.already, counts(1, 0));
});

// Replace mine (M203): your song takes the tags of the file, also none.
test('Replace mine takes the tags from the file', () => {
  const taken = plan({ songs: [song('s1', { tags: ['folk'] })] }, { songs: [deviceSong('s1', { tags: ['slow'] })] }, 'replace');
  assert.deepEqual(taken.writes.songs[0].tags, ['folk']);
  const dropped = plan({ songs: [song('s1')] }, { songs: [deviceSong('s1', { tags: ['folk'] })] }, 'replace');
  assert.equal('tags' in dropped.writes.songs[0], false);
});

// Replace mine (T-098): your song takes the transposition of the file, also none.
test('Replace mine takes the transposition from the file', () => {
  const taken = plan({ songs: [song('s1', { transpose: 4 })] }, { songs: [deviceSong('s1')] }, 'replace');
  assert.equal(taken.writes.songs[0].transpose, 4);
  const dropped = plan({ songs: [song('s1')] }, { songs: [deviceSong('s1', { transpose: 4 })] }, 'replace');
  assert.equal('transpose' in dropped.writes.songs[0], false);
});

// Case C: another id and the same content — skipped; a setlist of the file points to the device's song.
test('a song with another id and the same content is already there and setlists point to it', () => {
  const result = plan(
    { songs: [song('s1')], setlists: [setlist('l1', ['s1'])] },
    { songs: [deviceSong('mine', { title: 'Song s1' })] },
  );
  assert.deepEqual(result.result.already, counts(1, 0));
  assert.deepEqual(result.writes.songs, []);
  assert.deepEqual(result.writes.setlists.map((l) => l.songIds), [['mine']]);
});

// Case E: a new song is added with its id and its times from the file.
test('a new song is added with its id, fields and times from the file', () => {
  const file = song('s1', { source: 'akordy.sk', importedAt: '2026-11-01' });
  const result = plan({ songs: [file] }, { songs: [deviceSong('other', { title: 'Other' })] });
  assert.deepEqual(result.writes.songs, [file]);
  assert.deepEqual(result.result.added, counts(1, 0));
  assert.deepEqual(result.summary.songs, { new: 1, already: 0, differ: 0 });
});

// Case B: the same id, other content — a conflict; the choice decides.
test('case B: a song with the same id and other content is a conflict', () => {
  const file = song('s1', { text: 'G\nnew words' });
  const device = { songs: [deviceSong('s1', { source: 'mine.sk' })] };

  const skipped = plan({ songs: [file] }, device, 'skip');
  assert.deepEqual(skipped.conflicts, [{ type: 'song', title: 'Song s1', artist: 'Band' }]);
  assert.deepEqual(skipped.writes.songs, []);
  assert.deepEqual(skipped.result.skipped, counts(1, 0));

  // Replace mine: the file's fields (no source in the file: none), my id and added time, edited now.
  const replaced = plan({ songs: [file] }, device, 'replace');
  assert.deepEqual(replaced.writes.songs, [{ ...file, createdAt: DEVICE_TIME, updatedAt: NOW }]);
  assert.deepEqual(replaced.result.replaced, counts(1, 0));

  // Keep both: a new id, " (2)", the times from the file.
  const kept = plan({ songs: [file] }, device, 'keep-both');
  assert.deepEqual(kept.writes.songs, [{ ...file, id: 'new-1', title: 'Song s1 (2)' }]);
  assert.deepEqual(kept.result.added, counts(1, 0));
});

// Case D: another id, the same name (letter case and accents ignored), other content.
test('case D: a song with the same name and other content is a conflict with the one edited last', () => {
  const file = song('s1', { title: 'ticha noc', artist: 'GRUBER', text: 'G\nnew' });
  const older = deviceSong('old', { title: 'Tichá noc', artist: 'Gruber', updatedAt: '2026-11-01T00:00:00.000Z' });
  const newer = deviceSong('newer', { title: 'Tichá Noc', artist: 'Grubér', updatedAt: '2026-11-29T00:00:00.000Z' });
  const device = { songs: [older, newer] };

  assert.deepEqual(plan({ songs: [file] }, device).conflicts, [{ type: 'song', title: 'ticha noc', artist: 'GRUBER' }]);

  const replaced = plan({ songs: [file] }, device, 'replace');
  assert.deepEqual(replaced.writes.songs, [{ ...file, id: 'newer', createdAt: DEVICE_TIME, updatedAt: NOW }]);

  // Keep both keeps the file's id in case D; the number avoids every name on the device.
  const kept = plan({ songs: [file] }, device, 'keep-both');
  assert.deepEqual(kept.writes.songs, [{ ...file, title: 'ticha noc (2)' }]);
});

// Case D (M312): `ß` counts as `ss` in the name of a song and of a setlist.
test('a name with ß is the same name as with ss', () => {
  const file = song('s1', { title: 'Strasse', text: 'G\nnew' });
  const device = { songs: [deviceSong('d1', { title: 'Straße' })], setlists: [deviceSetlist('l1', [], { name: 'Spaß' })] };
  const kept = plan({ songs: [file], setlists: [setlist('l2', ['s1'], { name: 'Spass' })] }, device, 'keep-both');
  assert.deepEqual(kept.conflicts, [{ type: 'song', title: 'Strasse', artist: file.artist }]);
  assert.deepEqual(kept.writes.songs.map((s) => s.title), ['Strasse (2)']);
  assert.deepEqual(kept.writes.setlists.map((l) => l.name), ['Spass (2)']);
});

// Songs of the file with each other: the same content as an earlier one counts as that song.
test('a song of the file with the same content as an earlier one is not added twice', () => {
  const result = plan({
    songs: [song('s1'), song('s2', { title: 'Song s1' }), song('s3', { title: 'Song s1', text: 'other' })],
    setlists: [setlist('l1', ['s2', 's1'])],
  });
  assert.deepEqual(result.writes.songs.map((s) => s.id), ['s1', 's3']);
  assert.deepEqual(result.result.added, counts(1 + 1, 1));
  assert.deepEqual(result.result.already, counts(1, 0));
  // Both songs of the setlist became one: only its first place stays.
  assert.deepEqual(result.writes.setlists[0].songIds, ['s1']);
});

// Two songs of the file with the same name and other content are both imported, no conflict.
test('two versions of a song in one file are both added without a conflict', () => {
  const result = plan({ songs: [song('s1', { title: 'X' }), song('s2', { title: 'x', text: 'other' })] });
  assert.deepEqual(result.writes.songs.map((s) => s.title), ['X', 'x']);
  assert.deepEqual(result.conflicts, []);
});

// A device song is replaced at most once; the second song of the file for it is kept as both.
test('Replace mine replaces a device song once and keeps a second song for it as both', () => {
  const file = [song('s1', { text: 'first' }), song('s2', { title: 'Song s1', text: 'second' })];
  const result = plan({ songs: file, setlists: [setlist('l1', ['s1', 's2'])] }, { songs: [deviceSong('s1')] }, 'replace');
  assert.deepEqual(result.writes.songs, [
    { ...file[0], createdAt: DEVICE_TIME, updatedAt: NOW },
    { ...file[1], title: 'Song s1 (2)' },
  ]);
  assert.deepEqual(result.result.replaced, counts(1, 0));
  assert.deepEqual(result.result.added, counts(1, 1));
  assert.deepEqual(result.writes.setlists[0].songIds, ['s1', 's2']);
});

// A damaged stored record is never written over: the file's record gets a new id.
test('a song or setlist whose id a damaged stored record has gets a new id', () => {
  const result = plan(
    { songs: [song('bad')], setlists: [setlist('badlist', ['bad'])] },
    { damagedSongIds: ['bad'], damagedSetlistIds: ['badlist'] },
  );
  assert.deepEqual(result.writes.songs.map((s) => s.id), ['new-1']);
  assert.deepEqual(result.writes.setlists.map((l) => [l.id, l.songIds]), [['new-2', ['new-1']]]);
  assert.deepEqual(result.result.added, counts(1, 1));
});

// The same song can still be already there (by content) when its id is damaged on the device.
test('a song with a damaged stored id and the same content as a device song is already there', () => {
  const result = plan({ songs: [song('bad')] }, { songs: [deviceSong('mine', { title: 'Song bad' })], damagedSongIds: ['bad'] });
  assert.deepEqual(result.writes.songs, []);
  assert.deepEqual(result.result.already, counts(1, 0));
});

// Keep both: the first number that no song on the device or in this import has.
test('Keep both takes the first free number, also past names added in this import', () => {
  const file = song('s1', { text: 'other' });
  const result = plan(
    { songs: [file, song('s9', { title: 'Song s1 (3)', text: 'third' })] },
    { songs: [deviceSong('s1'), deviceSong('x', { title: 'song s1 (2)', text: 'x' })] },
    'keep-both',
  );
  assert.deepEqual(result.writes.songs.map((s) => s.title), ['Song s1 (3)', 'Song s1 (4)']);
});

// Keep both: a name longer than its maximum with the number is shortened so the number fits.
test('numberedName shortens the name so the number fits, without splitting a character', () => {
  assert.equal(numberedName('a'.repeat(200), 200, () => false), `${'a'.repeat(196)} (2)`);
  assert.equal(numberedName(`${'a'.repeat(195)}😀x`, 200, () => false), `${'a'.repeat(195)} (2)`);
  assert.equal(numberedName('Gig   tail', 9, () => false), 'Gig (2)');
  assert.equal(numberedName('X', 100, (name) => name !== 'X (4)'), 'X (4)');
});

// Importing the same file again after Keep both finds the conflict again and adds "(3)".
test('a second import of the same file after Keep both adds one more copy', () => {
  const file = song('s1', { text: 'other' });
  const first = plan({ songs: [file] }, { songs: [deviceSong('s1')] }, 'keep-both');
  const second = plan({ songs: [file] }, { songs: [deviceSong('s1'), ...first.writes.songs] }, 'keep-both');
  assert.deepEqual(second.writes.songs.map((s) => s.title), ['Song s1 (3)']);
});

// Setlists: the same id and the same content (name and songs after matching the songs) — already there.
test('a setlist with the same id, name and songs is already there', () => {
  const result = plan(
    { songs: [song('s1')], setlists: [setlist('l1', ['s1', 'gone'])] },
    { songs: [deviceSong('mine', { title: 'Song s1' })], setlists: [deviceSetlist('l1', ['mine', 'deleted'])] },
  );
  assert.deepEqual(result.writes.setlists, []);
  assert.deepEqual(result.result.already, counts(1, 1));
});

// Setlists: the same id and other content — a conflict; the choice decides.
test('a setlist with the same id and other content is a conflict', () => {
  const device = { songs: [deviceSong('s1'), deviceSong('s2')], setlists: [deviceSetlist('l1', ['s1'])] };
  const file = { setlists: [setlist('l1', ['s2', 's1'])] };

  const skipped = plan(file, device, 'skip');
  assert.deepEqual(skipped.conflicts, [{ type: 'setlist', name: 'Gig l1' }]);
  assert.deepEqual(skipped.writes.setlists, []);
  assert.deepEqual(skipped.result.skipped, counts(0, 1));

  const replaced = plan(file, device, 'replace');
  assert.deepEqual(replaced.writes.setlists, [{ ...deviceSetlist('l1', ['s2', 's1']), updatedAt: NOW }]);
  assert.deepEqual(replaced.result.replaced, counts(0, 1));

  const kept = plan(file, device, 'keep-both');
  assert.deepEqual(kept.writes.setlists, [setlist('new-1', ['s2', 's1'], { name: 'Gig l1 (2)' })]);
  assert.deepEqual(kept.result.added, counts(0, 1));
});

// The name is content: a setlist only renamed in letter case differs.
test('a setlist with the same id and a name in other letter case is a conflict', () => {
  const result = plan({ setlists: [setlist('l1', [], { name: 'GIG L1' })] }, { setlists: [deviceSetlist('l1', [])] });
  assert.equal(result.summary.setlists.differ, 1);
});

// Setlists with another id: the same name and songs — already; the same name and other songs — added with " (2)", no question.
test('a setlist with another id and the same name is already there or added with a number', () => {
  const device = { songs: [deviceSong('s1')], setlists: [deviceSetlist('mine', ['s1'], { name: 'Friday' })] };
  const same = plan({ setlists: [setlist('l1', ['s1'], { name: 'friday' })] }, device);
  assert.deepEqual(same.result.already, counts(0, 1));
  assert.deepEqual(same.writes.setlists, []);

  const other = plan({ setlists: [setlist('l1', [], { name: 'Fríday' })] }, device);
  assert.deepEqual(other.conflicts, []);
  assert.deepEqual(other.writes.setlists, [setlist('l1', [], { name: 'Fríday (2)' })]);
  assert.deepEqual(other.result.added, counts(0, 1));
  assert.deepEqual(other.summary.setlists, { new: 1, already: 0, differ: 0 });
});

// Setlists of the file point to the songs wherever they ended up, for each choice.
test('a setlist of the file points to its songs as skipped, replaced or added', () => {
  const songs = [song('b', { text: 'edited' }), song('e'), song('d', { title: 'Song mine', text: 'other' })];
  const device = { songs: [deviceSong('b'), deviceSong('mine', { text: 'mine' }), deviceSong('kept', { title: 'Kept' })] };
  const file = { songs, setlists: [setlist('l1', ['b', 'kept', 'unknown', 'e', 'd'])] };

  assert.deepEqual(plan(file, device, 'skip').writes.setlists[0].songIds, ['b', 'kept', 'e', 'mine']);
  assert.deepEqual(plan(file, device, 'replace').writes.setlists[0].songIds, ['b', 'kept', 'e', 'mine']);
  assert.deepEqual(plan(file, device, 'keep-both').writes.setlists[0].songIds, ['new-1', 'kept', 'e', 'd']);
});

// The question's summary and list, and the numbers already and damaged, are the same for every choice.
test('the conflicts, the summary and the damaged count do not depend on the choice', () => {
  const file = {
    songs: [song('a'), song('b', { text: 'edited' }), song('e'), song('e2', { title: 'Song e' })],
    setlists: [setlist('l1', ['b']), setlist('l2', ['e'])],
    damaged: { songs: 2, setlists: 1 },
  };
  const device = { songs: [deviceSong('a'), deviceSong('b')], setlists: [deviceSetlist('l1', ['a'])] };
  const plans = IMPORT_CHOICES.map((choice) => plan(file, device, choice));
  for (const each of plans) {
    assert.deepEqual(each.summary, { songs: { new: 1, already: 2, differ: 1 }, setlists: { new: 1, already: 0, differ: 1 } });
    assert.deepEqual(each.conflicts, [{ type: 'song', title: 'Song b', artist: 'Band' }, { type: 'setlist', name: 'Gig l1' }]);
    assert.deepEqual(each.result.already, counts(2, 0));
    assert.deepEqual(each.result.damaged, counts(2, 1));
  }
});

// Rule (Saving fails): changes made in another tab while the question is open are
// matched again with the choice made, without a new question (saveImport plans again on
// the data read when saving) — here your song was deleted, so the song of the file is
// added as new with its id and fields.
test('a plan made again after a change in another tab applies the choice to the new data', () => {
  const file = { songs: [song('a', { text: 'other words' })], setlists: [] };
  const asked = plan(file, { songs: [deviceSong('a')] }, 'skip');
  assert.deepEqual(asked.conflicts, [{ type: 'song', title: 'Song a', artist: 'Band' }]);
  const saved = plan(file, { songs: [] }, 'replace');
  assert.deepEqual(saved.conflicts, []);
  assert.deepEqual(saved.writes.songs, [song('a', { text: 'other words' })]);
  assert.deepEqual(saved.result.added, counts(1, 0));
  assert.deepEqual(saved.result.replaced, counts(0, 0));
});

// Keep both, case D with a damaged stored song of that id: the copy gets a new id (a damaged
// stored record is never written over) and the setlists of the file point to the copy.
test('Keep both in case D gives the copy a new id when a damaged stored song has the file id', () => {
  const file = { songs: [song('bad', { title: 'Song mine', text: 'other' })], setlists: [setlist('l1', ['bad'])] };
  const device = { songs: [deviceSong('mine', { text: 'mine' })], damagedSongIds: ['bad'] };
  const result = plan(file, device, 'keep-both');
  assert.deepEqual(result.writes.songs.map((s) => [s.id, s.title]), [['new-1', 'Song mine (2)']]);
  assert.deepEqual(result.writes.setlists[0].songIds, ['new-1']);
});

// Keep both: a setlist in conflict gets the first free number after its name, shortened to 100.
test('Keep both numbers a setlist in conflict past taken names and shortens it to 100 characters', () => {
  const name = 'g'.repeat(100);
  const device = { songs: [deviceSong('s1')], setlists: [deviceSetlist('l1', [], { name }), deviceSetlist('x', [], { name: `${'g'.repeat(96)} (2)` })] };
  const result = plan({ songs: [song('s1')], setlists: [setlist('l1', ['s1'], { name })] }, device, 'keep-both');
  assert.deepEqual(result.writes.setlists.map((l) => [l.id, l.name]), [['new-1', `${'g'.repeat(96)} (3)`]]);
});

// Records written are valid like stored ones, and no write touches a device id it should not
// (Replace: only its target; Keep both and Skip: no device song or setlist) or a damaged stored id.
test('the written records are valid and use no damaged or untouched device id', () => {
  const title = 't'.repeat(200);
  const file = {
    songs: [
      song('b', { title, text: 'edited' }), song('d', { title: 'Song mine', text: 'other' }),
      song('bad', { title: 'Fresh' }), song('e', { title: 'Song e' }),
    ],
    setlists: [setlist('l1', ['b', 'd', 'bad', 'e']), setlist('badlist', ['e'], { name: 'x'.repeat(100) }), setlist('l3', [])],
  };
  const device = {
    songs: [deviceSong('b', { title }), deviceSong('mine', { text: 'mine' }), deviceSong('untouched', { title: 'Other' })],
    setlists: [deviceSetlist('l1', ['untouched']), deviceSetlist('l3', ['untouched'], { name: 'Gig l3' })],
    damagedSongIds: ['bad'], damagedSetlistIds: ['badlist'],
  };
  for (const choice of IMPORT_CHOICES) {
    const { writes } = plan(file, device, choice);
    for (const record of writes.songs) {
      assert.deepEqual(validateSong(record), record, choice);
      assert.ok(!['bad', 'untouched'].includes(record.id), `${choice}: song id ${record.id}`);
    }
    for (const record of writes.setlists) {
      assert.deepEqual(validateSetlist(record), record, choice);
      assert.ok(record.id !== 'badlist', `${choice}: setlist id`);
    }
    const ids = [...writes.songs, ...writes.setlists].map((r) => r.id);
    assert.equal(new Set(writes.songs.map((r) => r.id)).size, writes.songs.length, choice);
    if (choice !== 'replace') assert.ok(!writes.songs.some((r) => device.songs.some((d) => d.id === r.id)), choice);
    if (choice === 'skip') assert.ok(!writes.setlists.some((r) => r.id === 'l1' || r.id === 'l3'), choice);
    assert.ok(ids.length > 0);
  }
});

// Same content and Replace mine (T-232): the private note counts, but a song of the file
// without one says nothing about yours (a setlist saved from a live room has no notes).
test('a private note of the file counts, a missing one leaves yours alone', () => {
  const summary = (fileNote, mine) => plan({ songs: [song('s1', fileNote)] }, { songs: [deviceSong('s1', mine)] });
  assert.equal(summary({ privateNote: 'capo 3' }, { privateNote: 'capo 2' }).summary.songs.differ, 1);
  assert.equal(summary({ privateNote: 'capo 3' }, {}).summary.songs.differ, 1);
  assert.deepEqual(summary({ privateNote: 'capo 3' }, { privateNote: 'capo 3' }).result.already, counts(1, 0));
  assert.deepEqual(summary({}, { privateNote: 'capo 3' }).result.already, counts(1, 0));
  const other = plan({ songs: [song('s1')] }, { songs: [deviceSong('mine', { title: 'Song s1', privateNote: 'capo 3' })] });
  assert.deepEqual(other.result.already, counts(1, 0), 'under another id too');
});

test('Replace mine takes the private note of the file, and keeps yours when the file has none', () => {
  const replaced = (fileSong) => plan({ songs: [song('s1', { text: 'other', ...fileSong })] }, { songs: [deviceSong('s1', { privateNote: 'mine' })] }, 'replace').writes.songs[0];
  assert.equal(replaced({ privateNote: 'theirs' }).privateNote, 'theirs');
  assert.equal(replaced({}).privateNote, 'mine');
  const without = plan({ songs: [song('s1', { text: 'other' })] }, { songs: [deviceSong('s1')] }, 'replace').writes.songs[0];
  assert.ok(validateSong(without));
  assert.equal('privateNote' in without, false);
});

test('two songs of the file that differ only in the private note are both added', () => {
  const result = plan({ songs: [song('s1', { privateNote: 'a' }), song('s2', { title: 'Song s1', privateNote: 'b' })] }, {});
  assert.deepEqual(result.writes.songs.map(({ privateNote }) => privateNote), ['a', 'b']);
});
