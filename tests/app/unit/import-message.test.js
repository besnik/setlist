// The words of the import messages (product spec import-export.md, "Checking the
// file", "Result"): every file error code and the lines of the result.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileErrorText, importResultMessage } from '../../../app/src/ui/components/import-message.js';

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
