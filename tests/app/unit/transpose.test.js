// Transposer (product spec songs.md, "Transpose" and "What transposing changes",
// T-098): every example of the spec and the edge cases of T-099.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newKey, transposeChord, transpositionOf } from '../../../app/src/domain/transpose.js';
import { mapChordProChords, parseChordPro } from '../../../app/src/domain/chordpro.js';
import { chordLineParts, isChordLine } from '../../../app/src/domain/chords.js';

/** @param {Partial<{ key: string, text: string, format: string, notation: string }>} fields */
const song = (fields) => ({ key: '', text: '', format: 'plain', notation: 'international', ...fields });
/** A transposition of a song in `key` by `shift`. */
const by = (shift, key = 'C', notation = 'international') => /** @type {any} */ (transpositionOf(song({ key, notation }), shift));
/** @param {string} line @param {any} t */
const chords = (line, t) => line.split(' ').map((word) => transposeChord(word, t)).join(' ');
/** A line of a plain song as the sheet shows it moved (components/plain-sheet.js). @param {string} line @param {any} t */
const moved = (line, t) => (isChordLine(line) ? chordLineParts(line, (word) => transposeChord(word, t)).map((part) => part.text).join('') : line);
/** The blocks of a chordpro song moved (components/chordpro-sheet.js). @param {string} text @param {any} t */
const movedBlocks = (text, t) => mapChordProChords(parseChordPro(text), (chord) => transposeChord(chord, t));

// Rule: given the transposition is 0, the song is shown exactly as written.
test('shift 0, twelve semitones or a bad shift move nothing', () => {
  for (const shift of [0, 12, -12, 24, 1.5, Number.NaN]) assert.equal(transpositionOf(song({ key: 'G' }), shift), null, String(shift));
});

// Rule: songs with the notation `unknown` are not transposed.
test('a song with notation unknown or missing is not transposed', () => {
  assert.equal(transpositionOf(song({ key: 'G', notation: 'unknown' }), 3), null);
  assert.equal(transpositionOf(song({ key: 'G', notation: '' }), 3), null);
});

test('−11 … +11 wrap into one octave up', () => {
  assert.equal(by(-2).shift, 10);
  assert.equal(by(-11).shift, 1);
  assert.equal(by(11).shift, 11);
});

// Rule: root and bass move, the rest stays; parentheses stay.
test('a chord moves its root and bass, the rest and parentheses stay', () => {
  assert.equal(transposeChord('F#m7/C#', by(2, 'E')), 'G#m7/D#');
  assert.equal(transposeChord('Am', by(3, 'Am')), 'Cm');
  assert.equal(transposeChord('(E)', by(3, 'E')), '(G)');
  assert.equal(transposeChord('Cmaj7', by(2)), 'Dmaj7');
  assert.equal(transposeChord('Em7b5', by(2)), 'F#m7b5');
});

// Rule (sharps or flats): G +3 → Bb Eb F; G +4 → B E F#.
test('sharps or flats follow the new key', () => {
  assert.equal(chords('G C D', by(3, 'G')), 'Bb Eb F');
  assert.equal(chords('G C D', by(4, 'G')), 'B E F#');
  assert.equal(chords('Em Am B7', by(1, 'Em')), 'Fm Bbm C7'); // Fm is a flat key
  assert.equal(chords('Em Am B7', by(-1, 'Em')), 'Ebm Abm Bb7'); // Ebm, not D#m: flats
});

test('the choice is the same for every chord of the song', () => {
  const t = by(1, 'C'); // Db major
  assert.equal(chords('C F G E7/G#', t), 'Db Gb Ab F7/A');
  const u = by(6, 'C'); // F# major
  assert.equal(chords('C F G Bb', u), 'F# B C# E');
});

// Rule (the new key): named from the table, the rest of the key stays.
test('the new key comes from the key table', () => {
  const major = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  const minor = ['Cm', 'C#m', 'Dm', 'Ebm', 'Em', 'Fm', 'F#m', 'Gm', 'G#m', 'Am', 'Bbm', 'Bm'];
  for (let shift = 1; shift < 12; shift++) {
    assert.equal(newKey('C', by(shift)), major[shift], `C +${shift}`);
    assert.equal(newKey('Cm', by(shift, 'Cm')), minor[shift], `Cm +${shift}`);
  }
  assert.equal(newKey('Am7', by(3, 'Am7')), 'Cm7');
  assert.equal(newKey('Ami', by(3, 'Ami')), 'Cmi');
  assert.equal(newKey('Cmaj7', by(1, 'Cmaj7')), 'Dbmaj7'); // maj7 is major: Db, not C#
  assert.equal(newKey(' G ', by(6, 'G')), 'Db');
});

// The key table with flats or sharps: the key itself decides the spelling of the chords.
test('minor and major keys on the same note may differ in spelling', () => {
  assert.equal(chords('Gm Cm D7', by(6, 'Gm')), 'C#m F#m G#7'); // C#m: sharps
  assert.equal(chords('G C D7', by(6, 'G')), 'Db Gb Ab7'); // Db: flats
});

test('a key that cannot be read as a chord has no new key', () => {
  for (const key of ['G dur', '', 'h', 'CΔ7']) assert.equal(newKey(key, by(2)), null, key);
  assert.equal(newKey('H', by(2, 'C', 'international')), null); // ambiguous
  assert.equal(newKey('Bb', by(2, 'C', 'german')), null); // ambiguous
});

// Rule (notation): a german song stays German.
test('a german song writes B as H and B flat as B, in every key', () => {
  const t = by(1, 'E', 'german'); // F major
  assert.equal(chords('E A H', t), 'F B C');
  assert.equal(chords('G D A', by(4, 'G', 'german')), 'H F# C#'); // H major: sharps
  assert.equal(chords('Dm F G', by(8, 'Dm', 'german')), 'Bm Db Eb'); // Bbm: flats, B flat still B
  assert.equal(chords('F C', by(5, 'F', 'german')), 'B F'); // B flat major
  assert.equal(chords('C G', by(-1, 'C', 'german')), 'H F#'); // H major (sharps): B flat would still be B
  assert.equal(chords('G D7', by(3, 'G', 'german')), 'B F7'); // never A#
  assert.equal(newKey('H', by(1, 'H', 'german')), 'C');
  assert.equal(newKey('B', by(1, 'B', 'german')), 'H');
  assert.equal(newKey('Gm', by(3, 'Gm', 'german')), 'Bm');
  assert.equal(newKey('Am', by(-1, 'Am', 'german')), 'G#m');
});

test('a german song with H and B in every key keeps the German names', () => {
  for (let shift = 1; shift < 12; shift++) {
    const t = by(shift, 'C', 'german');
    const moved = chords('C C# D Eb E F F# G Ab A B H', t).split(' ');
    assert.ok(!moved.includes('A#') && !moved.includes('Bb') && !moved.includes('Hb'), `+${shift}: ${moved}`);
  }
});

test('an international song writes B flat as Bb or A#, B as B', () => {
  assert.equal(chords('Bb B', by(2, 'D')), 'C C#');
  assert.equal(chords('G A', by(3, 'G')), 'Bb C'); // Bb major
  assert.equal(chords('E G#', by(2, 'E')), 'F# A#'); // F# major: sharps
});

// Rule: ambiguous chords stay as written.
test('ambiguous chords stay as written', () => {
  assert.equal(transposeChord('H', by(2)), 'H');
  assert.equal(transposeChord('Hm7', by(2)), 'Hm7');
  assert.equal(transposeChord('C/H', by(2)), 'C/H');
  const g = by(2, 'C', 'german');
  assert.equal(transposeChord('Bb', g), 'Bb');
  assert.equal(transposeChord('Hb', g), 'Hb');
  assert.equal(transposeChord('G/Bb', g), 'G/Bb');
  assert.equal(transposeChord('B#', g), 'B#');
  assert.equal(transposeChord('H#', g), 'D');
  assert.equal(transposeChord('B', g), 'C');
});

// Rule: words outside the pattern stay as written (CΔ7, Ch7, lowercase names).
test('words outside the chord pattern stay as written', () => {
  for (const word of ['CΔ7', 'Ch7', 'es', 'fis', 'Eis', '|', 'x2', 'N.C.', 'Capo']) assert.equal(transposeChord(word, by(2)), word);
});

// Rule: in a plain song a moved chord keeps its column; the spaces after it take the difference.
test('a plain chord line keeps the columns', () => {
  assert.equal(moved('G       C   D', by(3, 'G')), 'Bb      Eb  F');
  assert.equal(moved('Bb      Eb  F', by(-3, 'Bb')), 'G       C   D');
  assert.equal(moved('   Am      C', by(1, 'Am')), '   Bbm     Db');
  assert.equal(moved('G C D  ', by(3, 'G')), 'Bb Eb F  ');
});

test('at least one space stays between two chords, then the rest moves right', () => {
  assert.equal(moved('E A D', by(1)), 'F Bb Eb');
  assert.equal(moved('C F  G', by(1)), 'Db Gb Ab');
  assert.equal(moved('C F G      Am', by(1)), 'Db Gb Ab   Bbm');
});

test('bar marks stay as written and keep their place', () => {
  assert.equal(moved('| G | C | D |', by(2, 'G')), '| A | D | E |');
  assert.equal(moved('|: C  G :| x2', by(3)), '|: Eb Bb :| x2');
  assert.equal(moved('N.C. G', by(2, 'G')), 'N.C. A');
});

test('chords in parentheses on a plain line keep them', () => {
  assert.equal(moved('C   (E)  Am', by(3)), 'Eb  (G)  Cm');
});

test('a lyric line is not changed', () => {
  for (const line of ['Am I wrong', 'A man walks in', 'Capo 2', '', '   ']) assert.equal(moved(line, by(2)), line);
});

test('tabs on a chord line stay', () => {
  assert.equal(moved('G\tD\t\tEm', by(2, 'G')), 'A\tE\t\tF#m');
  assert.equal(moved('Bb\tEb', by(-1, 'Bb')), 'A\tD');
});

// Rule: in a chordpro song only bracket chords of the pattern move.
test('chordpro: bracket chords move, comments and text stay', () => {
  const text = '{comment: Capo 2}\n{start_of_chorus}\n[G]Amazing [C]grace, [(D)]how [CΔ7]sweet\n{end_of_chorus}\nNo [H]chords | x2';
  const blocks = movedBlocks(text, by(2, 'G'));
  assert.deepEqual(blocks, [
    { type: 'comment', text: 'Capo 2' },
    {
      type: 'section', kind: 'chorus', mark: 'R:', lines: [
        { type: 'line', pieces: [{ chord: 'A', text: 'Amazing ' }, { chord: 'D', text: 'grace, ' }, { chord: '(E)', text: 'how ' }, { chord: 'CΔ7', text: 'sweet' }] },
      ],
    },
    { type: 'line', pieces: [{ chord: '', text: 'No ' }, { chord: 'H', text: 'chords | x2' }] },
  ]);
});

test('chordpro: the blocks as read are not changed', () => {
  const blocks = parseChordPro('[G]la');
  mapChordProChords(blocks, (chord) => transposeChord(chord, by(2, 'G')));
  assert.deepEqual(blocks, [{ type: 'line', pieces: [{ chord: 'G', text: 'la' }] }]);
});

// Rule: without a key, the first chord stands for the key.
test('without a key the first chord decides sharps or flats', () => {
  const plain = song({ text: 'Intro\nAmazing grace\n   F     C\nla la\nG D' });
  assert.equal(transpositionOf(plain, 5)?.flats, true); // F +5 = Bb
  assert.equal(transpositionOf(plain, 1)?.flats, false); // F +1 = F#
  const pro = song({ format: 'chordpro', text: '{comment: Capo 2}\n[CΔ7]la [Dm]la [G]la' });
  assert.equal(transpositionOf(pro, 5)?.flats, true); // CΔ7 does not count; Dm +5 = Gm
  assert.equal(transpositionOf(song({ text: 'Em/G' }), 1)?.flats, true); // slash chord by its root, minor: Fm
});

test('a key that cannot be read falls back to the first chord', () => {
  assert.equal(transpositionOf(song({ key: 'G dur', text: 'F C' }), 5)?.flats, true);
  assert.equal(transpositionOf(song({ key: 'H', text: 'F C' }), 5)?.flats, true); // H is ambiguous in an international song
});

test('a song without a key or chord uses sharps', () => {
  assert.deepEqual(transpositionOf(song({ text: 'just lyrics' }), 1), { shift: 1, notation: 'international', flats: false });
});

test('the first chord fallback skips ambiguous chords', () => {
  assert.equal(transpositionOf(song({ text: 'H F' }), 5)?.flats, true);
});

// Rule (M010, T-089): German spelled names move like letter names; the moved chord is
// written with letter names in the song's notation.
test('German spelled names move and are written with letter names', () => {
  assert.equal(transposeChord('Es', by(2)), 'F');
  assert.equal(transposeChord('Fis', by(1)), 'G');
  assert.equal(transposeChord('Fismi7', by(2)), 'G#mi7');
  assert.equal(transposeChord('Gis/Dis', by(2, 'Es')), 'Bb/F');
  assert.equal(transposeChord('(As)', by(1, 'F')), '(A)');
  assert.equal(transposeChord('Cis7', by(10, 'Es', 'german')), 'H7');
  assert.equal(transposeChord('Des', by(9, 'Es', 'german')), 'B');
  assert.equal(newKey('Es', by(2, 'Es')), 'F');
  assert.equal(newKey('Fism', by(1, 'Fism', 'german')), 'Gm');
});

test('a spelled key or first chord decides sharps or flats', () => {
  assert.equal(by(1, 'Es').flats, false); // E
  assert.equal(by(2, 'Es').flats, true); // F
  assert.equal(transpositionOf(song({ text: 'Des  Ges\nla la' }), 2)?.flats, true); // Eb
});

test('a plain chord line with spelled names keeps the columns', () => {
  assert.equal(moved('Es    Fis   B', by(2)), 'F     G#    C#');
  assert.equal(moved('Es ist ein Ros', by(2)), 'Es ist ein Ros');
});

// Rule (accepted false positive): a lyric line Des moves with the transposition.
test('a lyric line made only of a spelled name moves', () => {
  assert.equal(moved('Des', by(2, 'Es')), 'Eb');
});

test('chordpro: spelled names in brackets move', () => {
  const [line] = movedBlocks('[Es]Hello [Fis]world', by(2, 'C'));
  assert.deepEqual(/** @type {any} */ (line).pieces.map((/** @type {any} */ piece) => piece.chord), ['F', 'G#']);
});

// Rule (M202): a non-breaking space counts as one column; a label is never moved or changed.
test('a chord line with non-breaking spaces and a label keeps its columns', () => {
  const t = by(2, 'C');
  assert.equal(moved('C    G    Am', t), 'D    A    Bm');
  assert.equal(moved('R:  C    G    Am', t), 'R:  D    A    Bm');
  assert.equal(moved('1. C  G (x2)', t), '1. D  A (x2)');
  // a longer chord takes the spaces after it, also when they are non-breaking
  assert.equal(moved('B   C', by(1, 'B')), 'C   C#');
});

// Rule (M202, T-163): the shapes of song websites move like other chords; a moved chord
// with ♯ or ♭ is written with # and b.
test('the shapes of song websites move, the rest stays', () => {
  const cases = { CM7: 'DM7', 'A-7': 'H-7', 'C°7': 'D°7', Cø: 'Dø', 'C6/9': 'D6/9', 'Cm7(b5)': 'Dm7(b5)', 'A7(#9)/E': 'H7(#9)/F#', '(C(add9))': '(D(add9))' };
  for (const [word, moved] of Object.entries(cases)) assert.equal(transposeChord(word, by(2, 'C', 'german')), moved, word);
});

// Rule (M202, T-173): the forms of the ChordPro chord list move like other chords.
test('the forms of the ChordPro chord list move, the rest stays', () => {
  const cases = { 'Cm7-5/F': 'Dm7-5/G', 'C7-5': 'D7-5', 'C^7': 'D^7', 'A7alt': 'H7alt', '(F^)': '(G^)' };
  for (const [word, moved] of Object.entries(cases)) assert.equal(transposeChord(word, by(2, 'C', 'german')), moved, word);
  assert.equal(moved('Dm7-5/G  G7  Am', by(2)), 'Em7-5/A  A7  Bm');
});

test('transposing a chord with ♯ or ♭ writes # and b', () => {
  const up = by(2, 'F');
  assert.equal(transposeChord('B♭', up), 'C');
  assert.equal(transposeChord('E♭/G', up), 'F/A');
  assert.equal(transposeChord('G7♭9', up), 'A7b9');
  assert.equal(transposeChord('F♯m', up), 'G#m');
  assert.equal(newKey('B♭', up), 'C');
  assert.equal(newKey('E♭', by(1, 'E♭')), 'E');
});

// Rule: a key with `-` is minor for the choice of sharps or flats (`A-` +3 is C minor: flats).
test('a key with - is minor', () => {
  assert.equal(by(3, 'A-').flats, true);
  assert.equal(newKey('A-', by(3, 'A-')), 'C-');
  assert.equal(by(3, 'A').flats, false); // C major: sharps
  assert.equal(newKey('A-7', by(1, 'A-7')), 'Bb-7');
});
