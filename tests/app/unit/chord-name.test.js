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
  for (const word of ['CΔ7', 'Ch7', 'Co', 'CM', 'C-D', 'A--', 'C()', 'C(b5', 'C(,b5)', 'C(b5)(b9)', 'es', 'fis', 'ES', 'Esb', 'Fis#', 'Eis', 'Hes', 'Fisis', 'am', 'add', '(chorus)', 'x2', '|', 'N.C.', '', 'C/', '(C']) {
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

// Rule (M202, T-163): the shapes of song websites — `M` before a number for major, `-`
// for minor, `°` and `ø`, `6/9`, one group of extensions in parentheses at the end.
test('every example of the shapes of song websites is a chord and is written back as written', () => {
  const examples = ['CM7', 'CM9', 'A-', 'A-7', 'C°', 'C°7', 'Cø', 'Cø7', 'C6/9', 'Am6/9', 'Cm7(b5)', 'A7(#9)', 'C(add9)', 'G7(b9,#5)', 'Cm7(b5)/G', '(A7(#9))', 'Fis-7', 'Hmi7(b5)'];
  for (const word of examples) {
    assert.equal(isChord(word), true, word);
    assert.equal(formatChord(/** @type {any} */ (parseChord(word))), word);
  }
  assert.deepEqual(parseChord('G7(b9,#5)/H'), {
    root: { letter: 'G', accidental: '' }, rest: '7(b9,#5)', bass: { letter: 'H', accidental: '' }, parens: false,
  });
  assert.deepEqual(parseChord('Am6/9'), { root: { letter: 'A', accidental: '' }, rest: 'm6/9', bass: null, parens: false });
});

test('the shapes stay strict: M only before a number, one group in parentheses at the end', () => {
  for (const word of ['CM', 'CMaj7', 'C-D', 'A--', 'C()', 'C(b5', 'C(,b5)', 'C(b5,)', 'C(b5)(b9)', 'C(b5)7', 'C°°x', 'C6/', 'CΔ7', 'Ch7', 'Co', 'A- ']) {
    assert.equal(isChord(word), false, word);
  }
});

test('a chord with - is minor; M is major', () => {
  for (const word of ['A-', 'A-7', 'C-6/9']) assert.equal(isMinor(/** @type {any} */ (parseChord(word))), true, word);
  for (const word of ['CM7', 'C°', 'Cø7', 'C6/9', 'C(add9)']) assert.equal(isMinor(/** @type {any} */ (parseChord(word))), false, word);
});

// Rule (M202, T-163): ♯ and ♭ mean # and b wherever those stand; a chord is shown as
// written while it does not change.
test('the signs ♯ and ♭ are read as # and b and written back as written', () => {
  assert.deepEqual(parseChord('F♯m'), { root: { letter: 'F', accidental: '#' }, rest: 'm', bass: null, parens: false, written: 'F♯m' });
  assert.deepEqual(parseChord('E♭/G')?.root, { letter: 'E', accidental: 'b' });
  assert.deepEqual(parseChord('C/B♭')?.bass, { letter: 'B', accidental: 'b' });
  assert.equal(parseChord('G7♭9')?.rest, '7b9');
  assert.equal(parseChord('A7(♯9)')?.rest, '7(#9)');
  for (const word of ['F♯m', 'B♭', 'E♭/G', 'G7♭9', 'A7(♯9)', '(B♭)', 'F♯m7b5']) {
    assert.equal(isChord(word), true, word);
    assert.equal(formatChord(/** @type {any} */ (parseChord(word))), word);
  }
  for (const word of ['♯', 'F♯♯', 'f♯m', 'Es♭']) assert.equal(isChord(word), false, word);
});

test('a chord with ♯ or ♭ whose note changes is written with # and b', () => {
  const chord = /** @type {any} */ (parseChord('E♭/G'));
  assert.equal(formatChord({ ...chord, bass: { letter: 'A', accidental: '' } }), 'Eb/A');
  const seventh = /** @type {any} */ (parseChord('B♭7♭9'));
  assert.equal(formatChord({ ...seventh, root: { letter: 'C', accidental: '' } }), 'C7b9');
});

// Rule (M202, T-173): the forms of the ChordPro chord list — `-` before a number for a
// flat, `^` for major seventh, `alt`.
test('every example of the ChordPro chord list is a chord and is written back as written', () => {
  const examples = ['C7-5', 'Cm7-5', 'Cm7-5/F', 'Dm7-5/G', 'G7-9', 'C^', 'C^7', 'C^9', 'Am^7', 'G7alt', 'Galt', '(F^7)', 'Hmi7-5', 'Fis^7', 'B♭^7'];
  for (const word of examples) {
    assert.equal(isChord(word), true, word);
    assert.equal(formatChord(/** @type {any} */ (parseChord(word))), word);
  }
  assert.deepEqual(parseChord('Cm7-5/F'), {
    root: { letter: 'C', accidental: '' }, rest: 'm7-5', bass: { letter: 'F', accidental: '' }, parens: false,
  });
  for (const word of ['C7-', 'C7-x', 'C-^-', 'Calt-', 'C7ALT', 'C7Alt', 'C^^x']) assert.equal(isChord(word), false, word);
});

test('a - after a number is a flat, not minor; ^ and alt are not minor', () => {
  for (const word of ['C7-5', 'G7-9', 'C^7', 'G7alt']) assert.equal(isMinor(/** @type {any} */ (parseChord(word))), false, word);
  for (const word of ['Cm7-5', 'C-7-5', 'Am^7']) assert.equal(isMinor(/** @type {any} */ (parseChord(word))), true, word);
});
