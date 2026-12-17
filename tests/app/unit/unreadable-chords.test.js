// Chords the app cannot read (product spec songs.md, "Chords the app cannot read",
// T-101): every example of the spec.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { unreadableReport, unreadableTest } from '../../../app/src/domain/unreadable-chords.js';

/** @param {Partial<{ key: string, text: string, format: string, notation: string }>} fields */
const song = (fields) => ({ key: '', text: '', format: 'plain', notation: 'international', ...fields });
/** The words the test marks. */
const marked = (fields, words) => words.filter(unreadableTest(song(fields)));

// Rule: ambiguous chords — H in an international song.
test('in an international song a chord with H as root or bass is unreadable', () => {
  assert.deepEqual(marked({}, ['H', 'H7', 'Hm', 'E/H', 'H#', 'Hb', 'A', 'Bb', 'B', 'F#m7/C#']), ['H', 'H7', 'Hm', 'E/H', 'H#', 'Hb']);
});

// Rule: ambiguous chords — B#, Bb, Hb in a german song.
test('in a german song a chord with B#, Bb or Hb as root or bass is unreadable', () => {
  assert.deepEqual(marked({ notation: 'german' }, ['Bb', 'B#m', 'Hb7', 'F/Bb', 'B', 'H', 'H7', 'Fm/H']), ['Bb', 'B#m', 'Hb7', 'F/Bb']);
});

// Rule: in a chordpro song, brackets that are neither a chord nor a bar mark.
test('chordpro brackets that are neither a chord nor a bar mark are unreadable', () => {
  const chordpro = { format: 'chordpro' };
  assert.deepEqual(marked(chordpro, ['CΔ7', 'Ch7', 'Intro', 'fis', 'Fis', 'Es7', 'G', 'Am7', 'Cm7-5', 'C^7', 'G7alt', '|', 'x2', 'N.C.', '%']), ['CΔ7', 'Ch7', 'Intro', 'fis']);
  assert.deepEqual(marked(chordpro, ['H7']), ['H7']);
});

// Rule: a chord in parentheses counts by its content; bar marks never.
test('a chord in parentheses counts by its content', () => {
  assert.deepEqual(marked({}, ['(H7)', '(D)', '|', 'x2', 'N.C.']), ['(H7)']);
  assert.deepEqual(marked({ format: 'chordpro' }, ['(H7)', '(D)', '(Intro)']), ['(H7)', '(Intro)']);
});

// Rule: in a plain song only words of chord lines can be unreadable.
test('in a plain song only chord lines count', () => {
  const text = 'H7   E\nHere is H in a lyric line\nCΔ7 G\n';
  assert.deepEqual(unreadableReport(song({ text })).chords, ['H7']);
});

// Rule: nothing is marked in a song with the notation unknown.
test('nothing is unreadable in a song with the notation unknown', () => {
  assert.deepEqual(marked({ notation: 'unknown' }, ['H', 'Bb']), []);
  assert.deepEqual(marked({ notation: 'unknown', format: 'chordpro' }, ['Intro']), []);
  const report = unreadableReport(song({ notation: 'unknown', key: 'H', text: 'H7 E' }));
  assert.equal(report.count, 0);
  assert.equal(report.fix, null);
});

// Rule: each written form once, in the order of its first appearance.
test('the list has each written form once, in order of first appearance', () => {
  const text = 'E   H7\nla la\nH7  E/H  H7\nE  (H7)';
  const report = unreadableReport(song({ text }));
  assert.deepEqual(report.chords, ['H7', 'E/H', '(H7)']);
  assert.equal(report.count, 3);
});

test('a chordpro song lists its brackets in order', () => {
  const text = '{title: X}\n[Intro]\n[G]Amazing [H7]grace\n[CΔ7]how [H7]sweet';
  assert.deepEqual(unreadableReport(song({ format: 'chordpro', text })).chords, ['Intro', 'H7', 'CΔ7']);
});

// Rule: an ambiguous key counts as one more item; a key that is not a chord does not.
test('an ambiguous key counts as one more item', () => {
  const report = unreadableReport(song({ key: 'H', text: 'E A' }));
  assert.equal(report.key, 'H');
  assert.equal(report.count, 1);
  assert.equal(report.ambiguous, true);
  assert.equal(unreadableReport(song({ key: 'G dur', text: 'E A' })).count, 0);
  assert.equal(unreadableReport(song({ key: 'Bb', notation: 'german' })).key, 'Bb');
  assert.equal(unreadableReport(song({ key: ' H ' })).key, 'H');
});

test('a song with nothing unreadable has an empty report', () => {
  assert.deepEqual(unreadableReport(song({ key: 'G', text: 'G  C  D\nla la' })), { chords: [], key: null, count: 0, ambiguous: false, fix: null });
});

// Rule: the hint by the reason — ambiguous or unknown chords.
test('ambiguous is true only when an item is an ambiguous chord of the pattern', () => {
  assert.equal(unreadableReport(song({ text: 'H7 E' })).ambiguous, true);
  assert.equal(unreadableReport(song({ format: 'chordpro', text: '[CΔ7]la [Intro]' })).ambiguous, false);
  assert.equal(unreadableReport(song({ format: 'chordpro', text: '[CΔ7]la [H]' })).ambiguous, true);
});

// Rule: the switch is offered only when the other notation leaves nothing unreadable.
test('the switch is offered only when the other notation fixes everything', () => {
  assert.equal(unreadableReport(song({ key: 'E', text: 'E  H7\nE/H A' })).fix, 'german');
  assert.equal(unreadableReport(song({ key: 'H', text: 'E A' })).fix, 'german');
  assert.equal(unreadableReport(song({ notation: 'german', text: 'Bb F/Bb' })).fix, 'international');
  // H7 is fixed by German, but Bb is then ambiguous.
  assert.equal(unreadableReport(song({ text: 'H7 Bb' })).fix, null);
  // CΔ7 is unreadable in any notation.
  assert.equal(unreadableReport(song({ format: 'chordpro', text: '[H7]la [CΔ7]' })).fix, null);
  assert.equal(unreadableReport(song({ text: 'G C' })).fix, null);
});

// Rule (M010, T-089): German spelled names are not ambiguous in either notation.
test('German spelled names are never unreadable', () => {
  const words = ['Es', 'Fis', 'Gis/Dis', '(As)', 'Cis7'];
  for (const notation of ['international', 'german']) {
    assert.deepEqual(marked({ notation }, words), [], notation);
    assert.deepEqual(marked({ notation, format: 'chordpro' }, words), [], notation);
  }
  assert.equal(unreadableReport(song({ format: 'chordpro', text: '[Fis]la [Es]la', key: 'Es' })).count, 0);
});

// Rule (M202, T-163): the shapes of song websites are chords of the pattern; ♯ and ♭
// count as # and b, so a ♭ chord is ambiguous where its b chord is.
test('the shapes of song websites are readable; ♭ counts as b', () => {
  const words = ['CM7', 'C6/9', 'Cm7(b5)', 'A7(#9)', 'C°', 'Cø', 'A-7', 'F♯m', 'E♭/G'];
  assert.deepEqual(marked({ format: 'chordpro', notation: 'international' }, words), []);
  assert.deepEqual(marked({ format: 'chordpro', notation: 'german' }, [...words, 'B♭', 'H♭7', 'F/B♭']), ['B♭', 'H♭7', 'F/B♭']);
  assert.deepEqual(marked({ format: 'chordpro', notation: 'international' }, ['H♭', 'Hø7']), ['H♭', 'Hø7']);
});
