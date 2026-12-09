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
  for (const word of ['CM7', 'C6/9', 'es', 'fis', 'ES', 'Esb', 'Fis#', 'Eis', 'Hes', 'Fisis', 'am', 'add', '(chorus)', 'x2', '|', 'N.C.', '', 'C/', '(C']) {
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

// Rule (M010, T-089): German spelled names stand for a root and its accidental, as
// the root and the bass note, and keep how they were written.
test('German spelled names are read as their letter and accidental', () => {
  assert.deepEqual(parseChord('Fismi7'), {
    root: { letter: 'F', accidental: '#', spelled: true }, rest: 'mi7', bass: null, parens: false,
  });
  assert.deepEqual(parseChord('Gis/Dis'), {
    root: { letter: 'G', accidental: '#', spelled: true }, rest: '', bass: { letter: 'D', accidental: '#', spelled: true }, parens: false,
  });
  assert.deepEqual(parseChord('H/Fis')?.bass, { letter: 'F', accidental: '#', spelled: true });
  const notes = { Es: 'Eb', As: 'Ab', Des: 'Db', Ges: 'Gb', Cis: 'C#', Fis: 'F#', Gis: 'G#', Dis: 'D#', Ais: 'A#' };
  for (const [spelled, letters] of Object.entries(notes)) {
    const { root } = /** @type {any} */ (parseChord(spelled));
    assert.equal(`${root.letter}${root.accidental}`, letters, spelled);
  }
});

test('every chord example with spelled names is a chord and is written back as written', () => {
  for (const word of ['Es', 'As', 'Des', 'Ges', 'Cis', 'Fis', 'Gis', 'Dis', 'Ais', 'Fism', 'Fismi7', 'Cis7', 'Esmaj7', 'Gis/Dis', 'H/Fis', '(As)', 'Assus4', 'Desdim']) {
    assert.equal(isChord(word), true, word);
    assert.equal(formatChord(/** @type {any} */ (parseChord(word))), word);
  }
});

// Rule: the spelled name comes first, but a letter chord such as Asus4 still reads as A + sus4.
test('Asus4 and Esus2 are still a letter with sus', () => {
  assert.deepEqual(parseChord('Asus4'), { root: { letter: 'A', accidental: '' }, rest: 'sus4', bass: null, parens: false });
  assert.deepEqual(parseChord('Esus2'), { root: { letter: 'E', accidental: '' }, rest: 'sus2', bass: null, parens: false });
  assert.equal(isMinor(/** @type {any} */ (parseChord('Fism'))), true);
  assert.equal(isMinor(/** @type {any} */ (parseChord('Esmaj7'))), false);
});
