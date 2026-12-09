// Song header (product spec songs.md, "Song format (M004)", Song header): the format
// and notation fallbacks, line ends in every format, and the header of the sample songs.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NOTATIONS, SONG_FORMATS, songFormat, songNotation, splitLines } from '../../../app/src/domain/songs.js';
import { SAMPLE_SONGS } from '../../../app/src/data/sample-songs.js';
import { parseChordPro } from '../../../app/src/domain/chordpro.js';
import { isChordLine } from '../../../app/src/domain/chords.js';
import { songView } from '../../../app/src/ui/views/song-view.js';

// Rule: a missing or unknown format is shown as `plain`.
test('a missing or unknown format counts as plain', () => {
  assert.equal(songFormat('plain'), 'plain');
  assert.equal(songFormat('chordpro'), 'chordpro');
  for (const unknown of [undefined, null, '', 'ChordPro', 'tabs', 1]) assert.equal(songFormat(unknown), 'plain', String(unknown));
});

// Rule: a missing or unknown notation counts as `unknown` (changed in M005).
test('a missing or unknown notation counts as unknown', () => {
  assert.equal(songNotation('international'), 'international');
  assert.equal(songNotation('german'), 'german');
  assert.equal(songNotation('unknown'), 'unknown');
  for (const unknown of [undefined, null, '', 'German', 'czech', 0]) assert.equal(songNotation(unknown), 'unknown', String(unknown));
});

// Rule: `\r\n` and `\r` count as one line break, like `\n`; empty lines keep their place.
test('lines split on \\r\\n, \\r and \\n', () => {
  assert.deepEqual(splitLines('a\r\nb\rc\nd'), ['a', 'b', 'c', 'd']);
  assert.deepEqual(splitLines('a\r\n\r\nb\n'), ['a', '', 'b', '']);
  assert.deepEqual(splitLines(''), ['']);
});

// Rule (`plain` format): Windows line ends show the same sheet as '\n' — no stray '\r'.
test('the plain sheet reads Windows line ends', () => {
  const sheet = (text) => /<div class="song-sheet"[^>]*>[\s\S]*<\/div>/.exec(String(songView({ id: 'x', title: 'x', artist: '', key: '', text, format: 'plain', notation: 'international' }, 16)))[0];
  assert.equal(sheet('G  C\r\nla la\rend'), sheet('G  C\nla la\nend'));
});

// Rule (Sample songs): the four English songs are `plain`, `international`, with no source.
test('the sample songs carry a valid song header', () => {
  for (const song of SAMPLE_SONGS) {
    assert.ok(SONG_FORMATS.includes(song.format), `${song.title} has a known format`);
    assert.ok(NOTATIONS.includes(song.notation), `${song.title} has a known notation`);
    if (song.importedAt !== undefined) assert.match(song.importedAt, /^\d{4}-\d{2}-\d{2}$/);
  }
  const englishIds = ['sample-amazing-grace', 'sample-house-of-the-rising-sun', 'sample-greensleeves', 'sample-when-the-saints'];
  const english = SAMPLE_SONGS.filter((song) => englishIds.includes(song.id));
  assert.equal(english.length, 4);
  for (const song of english) assert.deepEqual([song.format, song.notation, song.source], ['plain', 'international', undefined], song.title);
});

// Rules (Sample songs): Tancuj, tancuj, vykrúcaj is `chordpro` with verses 1. and 2., the
// chorus R: once and its later repeat as a reference; Tichá noc is `plain` with chord lines
// above its Slovak words.
test('the Slovak sample songs have their verses, chorus and chord lines', () => {
  const sample = (id) => SAMPLE_SONGS.find((song) => song.id === id);

  const tancuj = sample('sample-tancuj-tancuj-vykrucaj');
  assert.equal(tancuj.format, 'chordpro');
  const blocks = parseChordPro(tancuj.text);
  assert.deepEqual(blocks.filter((block) => block.type === 'section').map((block) => [block.kind, block.mark]),
    [['verse', '1.'], ['chorus', 'R:'], ['verse', '2.']]);
  assert.deepEqual(blocks.filter((block) => block.type === 'chorus-ref'), [{ type: 'chorus-ref', mark: 'R:' }]);

  const ticha = sample('sample-ticha-noc');
  assert.equal(ticha.format, 'plain');
  assert.equal(ticha.artist, 'Franz X. Gruber, Joseph Mohr');
  assert.equal(ticha.source, undefined);
  assert.equal(ticha.text.split('\n').filter(isChordLine).length, 6);
  assert.match(ticha.text, /Anjeli zleteli,/);
  assert.match(ticha.text, /Ježiško, Láska, Boh Syn!/);
});
