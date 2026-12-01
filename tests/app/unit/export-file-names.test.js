// The names of exported files (product spec import-export.md, "File names";
// domain/export-file-names.js).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  FILE_NAME_LIMIT, backupFileName, localDate, safeFileName, setlistFileName, setlistsFileName, songFileName, songsFileName,
} from '../../../app/src/domain/export-file-names.js';

// Rule: the date is today's date on the device, YYYY-MM-DD (local time).
test('the dated names use the device date', () => {
  const today = new Date(2026, 10, 30, 0, 30);
  assert.equal(localDate(today), '2026-11-30');
  assert.equal(localDate(new Date(2027, 0, 5, 23, 59)), '2027-01-05');
  assert.equal(backupFileName(today), 'setlist-backup-2026-11-30.json');
  assert.equal(songsFileName(today), 'setlist-songs-2026-11-30.json');
  assert.equal(setlistsFileName(today), 'setlist-setlists-2026-11-30.json');
});

// Rule: one song is named by its title, a setlist by its name; accents stay.
test('a song and a setlist are named by their title and name', () => {
  assert.equal(songFileName('Tichá noc'), 'Tichá noc.json');
  assert.equal(setlistFileName('Friday gig'), 'Friday gig.json');
  assert.equal(songFileName('Pieseň 🎸 o láske'), 'Pieseň 🎸 o láske.json');
});

// Rule: \ / : * ? " < > | and invisible control characters become '-'.
test('characters not allowed in file names become a dash', () => {
  assert.equal(songFileName('AC/DC: "Back" <in> Black? *|\\'), 'AC-DC- -Back- -in- Black- ---.json');
  assert.equal(songFileName('a\u0000b\tc\u007Fd'), 'a-b-c-d.json');
  assert.equal(songFileName('../../etc/passwd'), '-..-etc-passwd.json');
  // The mark that turns the text direction would make 'evil‮gpj.json' look like 'evilnosj.jpg'.
  assert.equal(songFileName('evil‮gpj'), 'evil-gpj.json');
  assert.equal(songFileName('zero​width﻿'), 'zero-width-.json');
});

// Rule: spaces and dots at the start and the end are removed; nothing left — 'song' / 'setlist'.
test('spaces and dots at the ends are removed, and an empty name gets a fallback', () => {
  assert.equal(songFileName('  .Song. . '), 'Song.json');
  assert.equal(songFileName(' ... '), 'song.json');
  assert.equal(songFileName(''), 'song.json');
  assert.equal(setlistFileName(' . '), 'setlist.json');
  assert.equal(safeFileName('', 'x'), 'x');
});

// Rule: a name longer than 80 characters is shortened to 80 (never inside an emoji,
// and not ending with a space or a dot).
test('a long name is shortened to 80 characters', () => {
  assert.equal(safeFileName('x'.repeat(200), 'song'), 'x'.repeat(FILE_NAME_LIMIT));
  assert.equal(safeFileName('x'.repeat(80), 'song'), 'x'.repeat(80));
  assert.equal(safeFileName(`${'x'.repeat(79)}🎸y`, 'song'), 'x'.repeat(79));
  assert.equal(safeFileName(`${'x'.repeat(78)} .yyy`, 'song'), 'x'.repeat(78));
});
