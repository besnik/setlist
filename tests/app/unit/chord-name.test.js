// Chord name (product spec songs.md, Chord lines and "What transposing changes"):
// reading a chord into its parts and writing it back.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatChord, isChord, isMinor, parseChord } from '../../../app/src/domain/chord-name.js';

test('a chord is read into root, accidental, rest and bass', () => {
  assert.deepEqual(parseChord('F#m7/C#'), {
    root: { letter: 'F', accidental: '#' }, rest: 'm7', bass: { letter: 'C', accidental: '#' }, parens: false,
  });
  assert.deepEqual(parseChord('Bb'), { root: { letter: 'B', accidental: 'b' }, rest: '', bass: null, parens: false });
  assert.deepEqual(parseChord('Hmi7'), { root: { letter: 'H', accidental: '' }, rest: 'mi7', bass: null, parens: false });
});

test('a chord in parentheses keeps them', () => {
  assert.deepEqual(parseChord('(E7/G#)'), {
    root: { letter: 'E', accidental: '' }, rest: '7', bass: { letter: 'G', accidental: '#' }, parens: true,
  });
});

test('words outside the pattern are not chords', () => {
  for (const word of ['CM7', 'C6/9', 'Es', 'Fis', 'am', 'add', '(chorus)', 'x2', '|', 'N.C.', '', 'C/', '(C']) {
    assert.equal(parseChord(word), null, word);
    assert.equal(isChord(word), false, word);
  }
});

test('writing a chord back gives the word as written', () => {
  for (const word of ['C', 'Am', 'Ami', 'F#m', 'Bb', 'Cmaj7', 'Dsus4', 'C+', 'Em7b5', 'E7/G#', 'D/F#', 'C/H', '(G)', '(E7/G#)', 'Hb', 'G7#5']) {
    assert.equal(formatChord(/** @type {any} */ (parseChord(word))), word);
  }
});

test('a chord is minor after m, mi or min, but not maj', () => {
  for (const word of ['Am', 'Ami', 'Amin', 'Am7', 'Ami7', 'F#m7/C#', '(Em)']) assert.equal(isMinor(/** @type {any} */ (parseChord(word))), true, word);
  for (const word of ['A', 'Cmaj7', 'A7', 'Asus4', 'Adim', 'Aadd9']) assert.equal(isMinor(/** @type {any} */ (parseChord(word))), false, word);
});
