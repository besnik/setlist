// The words of the import messages (product spec import-export.md, "Checking the
// file", "Conflicts", "Result", "A song text"): every file error code, every song text error code, the conflict question and the
// lines of the result.

import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFLICT_LINES, conflictQuestion, fileErrorText, guestWords, importResultMessage, songTextErrorText } from '../../../app/src/ui/components/import-message.js';
import { setLanguage } from '../../../app/src/ui/texts.js';

afterEach(() => setLanguage('en'));

const none = { songs: 0, setlists: 0 };
const result = (parts) => ({ added: none, replaced: none, already: none, skipped: none, damaged: none, ...parts });

test('each file error has its message', () => {
  assert.equal(fileErrorText({ code: 'too-big', megabytes: 25 }), 'The file is too big: 25 MB, at most 20 MB.');
  assert.equal(fileErrorText({ code: 'not-setlist-file' }), 'This is not a Setlist file.');
  assert.equal(fileErrorText({ code: 'newer-version' }), 'This file was made by a newer version of Setlist. Update the app, then import it again.');
  assert.equal(fileErrorText({ code: 'too-many-songs', count: 6200 }), 'The file holds too many songs: 6200, at most 5000.');
  assert.equal(fileErrorText({ code: 'too-many-setlists', count: 1001 }), 'The file holds too many setlists: 1001, at most 1000.');
  assert.equal(fileErrorText({ code: 'empty' }), 'The file has no songs or setlists.');
  assert.throws(() => fileErrorText({ code: 'unknown' }), /unknown error code/);
});

// Rule (A song text, M202): the messages of a song text that cannot go into the form.
test('each song text error has its message', () => {
  assert.equal(songTextErrorText({ code: 'not-text' }), 'This is not a Setlist file or a song text.');
  assert.equal(songTextErrorText({ code: 'not-utf8' }), 'Could not read the song text. Save the file as UTF-8 text, then import it again.');
  assert.equal(songTextErrorText({ code: 'empty' }), 'The file is empty.');
  assert.equal(songTextErrorText({ code: 'too-long', length: 61200 }), 'The song text is too long: 61 200 characters, at most 50 000.');
  assert.equal(songTextErrorText({ code: 'too-long', length: 1234567 }), 'The song text is too long: 1 234 567 characters, at most 50 000.');
  assert.throws(() => songTextErrorText({ code: 'unknown' }), /unknown error code/);
});

test('the result has one line for each number that is not zero, in the order of the spec', () => {
  assert.deepEqual(importResultMessage(result({
    added: { songs: 12, setlists: 1 },
    replaced: { songs: 2, setlists: 0 },
    already: { songs: 3, setlists: 1 },
    skipped: { songs: 2, setlists: 0 },
    damaged: { songs: 1, setlists: 1 },
  })), {
    title: 'Import done',
    lines: [
      'Added: 12 songs, 1 setlist.',
      'Replaced: 2 songs.',
      'Already on this device: 3 songs, 1 setlist.',
      'Skipped: 2 songs that differ, yours were kept.',
      'Left out: 1 damaged song, 1 damaged setlist.',
    ],
  });
});

test('singular and plural', () => {
  assert.deepEqual(importResultMessage(result({ added: { songs: 1, setlists: 2 } })).lines, ['Added: 1 song, 2 setlists.']);
  assert.deepEqual(importResultMessage(result({ skipped: { songs: 0, setlists: 1 } })).lines, ['Skipped: 1 setlist that differs, yours was kept.']);
  assert.deepEqual(importResultMessage(result({ skipped: { songs: 1, setlists: 1 } })).lines, ['Skipped: 1 song, 1 setlist that differ, yours were kept.']);
  assert.deepEqual(importResultMessage(result({ damaged: { songs: 2, setlists: 0 } })).lines, ['Left out: 2 damaged songs.']);
});

test('nothing added or replaced: "Nothing to import" with the same lines', () => {
  assert.deepEqual(importResultMessage(result({ already: { songs: 3, setlists: 0 }, damaged: { songs: 0, setlists: 1 } })), {
    title: 'Nothing to import',
    lines: ['Already on this device: 3 songs.', 'Left out: 1 damaged setlist.'],
  });
  assert.equal(importResultMessage(result({ replaced: { songs: 0, setlists: 1 } })).title, 'Import done');
});

// Rule (Conflicts): the question's title, summary line and list.
const summary = (songs, setlists = { new: 0, already: 0, differ: 0 }) => ({ songs, setlists });
const songConflict = (title, artist = 'Artist') => ({ type: 'song', title, artist });

test('the conflict question about songs', () => {
  const question = conflictQuestion({
    conflicts: [songConflict('Tichá noc', 'Franz X. Gruber'), songConflict('Hymn', '')],
    summary: summary({ new: 12, already: 3, differ: 2 }),
  });
  assert.deepEqual(question, {
    title: 'Some songs differ from yours',
    summary: 'In the file: 12 new songs, 3 songs you already have, 2 songs that differ.',
    label: 'These differ from your versions:',
    lines: ['Tichá noc — Franz X. Gruber', 'Hymn — Unknown artist'],
    more: null,
  });
});

test('the conflict question with a setlist among the conflicts', () => {
  const question = conflictQuestion({
    conflicts: [songConflict('Song'), { type: 'setlist', name: 'Friday gig' }],
    summary: summary({ new: 0, already: 1, differ: 1 }, { new: 1, already: 0, differ: 1 }),
  });
  assert.equal(question.title, 'Some items differ from yours');
  assert.equal(question.summary, 'In the file: 1 new setlist, 1 song you already have, 1 song and 1 setlist that differ.');
  assert.deepEqual(question.lines, ['Song — Artist', 'Friday gig (setlist)']);
});

test('the conflict question with one conflict says "differs"', () => {
  const question = conflictQuestion({ conflicts: [songConflict('Song')], summary: summary({ new: 0, already: 0, differ: 1 }) });
  assert.equal(question.summary, 'In the file: 1 song that differs.');
});

test('the conflict list shows at most 20 lines, then how many more', () => {
  const conflicts = Array.from({ length: CONFLICT_LINES + 5 }, (_, index) => songConflict(`Song ${index + 1}`));
  const question = conflictQuestion({ conflicts, summary: summary({ new: 0, already: 0, differ: 25 }) });
  assert.equal(CONFLICT_LINES, 20);
  assert.equal(question.lines.length, 20);
  assert.equal(question.lines[19], 'Song 20 — Artist');
  assert.equal(question.more, 'and 5 more');
  assert.equal(conflictQuestion({ conflicts: conflicts.slice(0, 20), summary: summary({ new: 0, already: 0, differ: 20 }) }).more, null);
});

// Rule (live-room.md, Save to my library): the same messages without a word of a file.
test('Save to my library has its own words', () => {
  assert.deepEqual(importResultMessage(result({ added: { songs: 2, setlists: 1 } }), guestWords()), { title: 'Saved to your library', lines: ['Added: 2 songs, 1 setlist.'] });
  assert.equal(importResultMessage(result({ already: { songs: 2, setlists: 1 } }), guestWords()).title, 'Already in your library');
  const summary = { songs: { new: 1, already: 0, differ: 1 }, setlists: { new: 1, already: 0, differ: 0 } };
  assert.equal(conflictQuestion({ conflicts: [{ type: 'song', title: 'A', artist: '' }], summary }, guestWords()).summary, 'In the setlist: 1 new song and 1 new setlist, 1 song that differs.');
});

// Rule (languages.md, "Sentences, numbers and dates"): a language orders the words its own
// way and picks its own plural forms, also for songs and setlists counted together.
test('the messages can be worded in a language with three plural forms', async () => {
  const slovak = {
    'common.songs': { one: '{count} pieseň', few: '{count} piesne', many: '{count} piesne', other: '{count} piesní' },
    'common.songsAndSetlists': '{songs} a {setlists}',
    'import.summary': 'V súbore: {parts}.',
    'import.newSongs': { one: '{count} nová pieseň', few: '{count} nové piesne', many: '{count} novej piesne', other: '{count} nových piesní' },
    'import.summary.already': 'už máš {items}',
    'import.summary.differ': { one: 'líši sa {items}', few: 'líšia sa {items}', many: 'líši sa {items}', other: 'líši sa {items}' },
    'import.skipped': 'Preskočené, lebo sa líšia: {items}.',
  };
  await setLanguage('sk', [{ code: 'sk', name: 'Slovenčina', load: async () => ({ default: slovak }), complete: false, offered: false }]);
  const { summary: line } = conflictQuestion({ conflicts: [songConflict('A')], summary: summary({ new: 12, already: 3, differ: 1 }, { new: 0, already: 1, differ: 1 }) });
  assert.equal(line, 'V súbore: 12 nových piesní, už máš 3 piesne a 1 setlist, líšia sa 1 pieseň a 1 setlist.');
  assert.deepEqual(importResultMessage(result({ skipped: { songs: 5, setlists: 0 } })).lines, ['Preskočené, lebo sa líšia: 5 piesní.']);
});
