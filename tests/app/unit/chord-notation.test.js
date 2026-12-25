// Chord notation in the display (product spec songs.md, "Chord notation (M010)"): the
// converter of domain/chord-notation.js — one chord, the key, a `plain` chord line
// keeping its columns, the chords of a `chordpro` song — and what the Song view, play
// mode and the lists show with each setting, also after a transposition, and German
// spelled names (T-089). Screens and Back from Settings are in
// e2e/chord-notation.spec.js.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chordDisplay, convertChord, shownKey } from '../../../app/src/domain/chord-notation.js';
import { chordLineParts, isChordLine } from '../../../app/src/domain/chords.js';
import { stageSong } from '../../../app/src/ui/components/stage-song.js';
import { transposeChip } from '../../../app/src/ui/components/key-chip.js';
import { transposePanel } from '../../../app/src/ui/components/transpose-panel.js';
import { songPart } from '../../../app/src/ui/views/song-view.js';
import { songList } from '../../../app/src/ui/views/songs-view.js';
import { setlistView } from '../../../app/src/ui/views/setlist-view.js';
import { pickerSongList } from '../../../app/src/ui/views/song-picker-view.js';
import { exportSongList } from '../../../app/src/ui/views/export-songs-view.js';

const song = (changes = {}) => ({
  id: 's1', title: 'Song', artist: 'Band', key: 'Hm', format: 'plain', notation: 'german',
  text: 'Hm      B\nla la la', createdAt: '2026-12-01T10:00:00.000Z', updatedAt: '2026-12-01T10:00:00.000Z', ...changes,
});
const text = (markup) => String(markup).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
const MARK = '<span class="unreadable-chord" title="Can&#39;t be transposed">';
/** A line of a plain song as the sheet shows it (components/plain-sheet.js), not transposed. */
const line = (shown, notation, chosen) => {
  if (!isChordLine(shown)) return shown;
  const { chord } = chordDisplay(song({ notation, text: shown }), chosen);
  return chordLineParts(shown, chord).map((part) => part.text).join('');
};

// Rule: given German, the B of an international song becomes H and Bb becomes B, at the
// root and the bass note; the rest stays.
test('German shows the chords of an international song with H and B', () => {
  const examples = { B: 'H', Bm7: 'Hm7', 'B#': 'H#', Bb: 'B', Bbmaj7: 'Bmaj7', 'F/Bb': 'F/B', 'E/B': 'E/H', '(Bb)': '(B)' };
  for (const [written, shown] of Object.entries(examples)) assert.equal(convertChord(written, 'international', 'german'), shown, written);
});

// Rule: given International, the H of a german song becomes B and B becomes Bb.
test('International shows the chords of a german song with B and Bb', () => {
  const examples = { H: 'B', Hmi: 'Bmi', 'H#': 'B#', B: 'Bb', B7: 'Bb7', Bmaj7: 'Bbmaj7', 'G/H': 'G/B', '(B)': '(Bb)' };
  for (const [written, shown] of Object.entries(examples)) assert.equal(convertChord(written, 'german', 'international'), shown, written);
});

// Rules: nothing else is re-spelled; As written, the song's own notation and `unknown`
// show the chord as written; words that are not chords stay.
test('only B and H change, and only between the two notations', () => {
  for (const chord of ['A#', 'Db', 'F#', 'Ab', 'C', 'Am7', 'D/F#']) {
    assert.equal(convertChord(chord, 'international', 'german'), chord);
    assert.equal(convertChord(chord, 'german', 'international'), chord);
  }
  assert.equal(convertChord('Bb', 'international', 'as-written'), 'Bb');
  assert.equal(convertChord('Bb', 'international', 'international'), 'Bb');
  assert.equal(convertChord('H', 'german', 'german'), 'H');
  assert.equal(convertChord('B', 'unknown', 'german'), 'B');
  assert.equal(convertChord('H', 'unknown', 'international'), 'H');
  for (const word of ['CΔ7', 'Ch7', 'Intro', '|', 'x2', 'N.C.', 'Bass']) assert.equal(convertChord(word, 'german', 'international'), word);
});

// Rule: ambiguous chords are shown as written, a slash chord with one ambiguous note whole.
test('ambiguous chords are shown as written', () => {
  for (const chord of ['H', 'H7', 'Hb', 'E/H', 'B/H']) assert.equal(convertChord(chord, 'international', 'german'), chord);
  for (const chord of ['B#', 'Bb', 'Hb', 'Bb7', 'F/Bb', 'H/Bb']) assert.equal(convertChord(chord, 'german', 'international'), chord);
});

// Rule: the key is converted as a chord when it can be read in the song's notation.
test('the key is converted as a chord, or shown as written', () => {
  assert.equal(shownKey(song(), 'international'), 'Bm');
  assert.equal(shownKey(song({ key: 'B', notation: 'german' }), 'international'), 'Bb');
  assert.equal(shownKey(song({ key: 'Bb', notation: 'international' }), 'german'), 'B');
  assert.equal(shownKey(song({ key: 'G dur' }), 'international'), 'G dur');
  assert.equal(shownKey(song({ key: 'H', notation: 'international' }), 'german'), 'H');
  assert.equal(shownKey(song({ key: '' }), 'international'), '');
  assert.equal(shownKey(song({ notation: 'unknown' }), 'international'), 'Hm');
  assert.equal(shownKey(song(), 'as-written'), 'Hm');
});

// Rule: a converted chord keeps its column; the spaces after it take the difference,
// at least one space stays between two chords; a tab keeps its own column.
test('a plain chord line keeps its columns', () => {
  assert.equal(line('B       E   B', 'german', 'international'), 'Bb      E   Bb');
  assert.equal(line('B E', 'german', 'international'), 'Bb E');
  assert.equal(line('Bb  Bb  F', 'international', 'german'), 'B   B   F');
  assert.equal(line('  B\tE', 'german', 'international'), '  Bb\tE');
  assert.equal(line('B  |  x2', 'german', 'international'), 'Bb |  x2');
  assert.equal(line('Hello B', 'german', 'international'), 'Hello B'); // a lyric line
});

// Rule (with transposition): the transposition first, then the conversion — a german
// song in C with C F G +3 shows Eb Ab B, with International Eb Ab Bb and the key C → Eb.
test('the conversion runs after the transposition', () => {
  const moved = song({ key: 'C', text: 'C   F   G', transpose: 3 });
  const german = chordDisplay(moved, 'as-written');
  assert.deepEqual(['C', 'F', 'G'].map(german.chord), ['Eb', 'Ab', 'B']);
  const international = chordDisplay(moved, 'international');
  assert.deepEqual(['C', 'F', 'G'].map(international.chord), ['Eb', 'Ab', 'Bb']);
  assert.equal(international.key, 'C');
  assert.equal(international.newKey, 'Eb');
  assert.equal(international.transposed, true);
  const hm = chordDisplay(song({ transpose: 3 }), 'international');
  assert.equal(hm.key, 'Bm');
  assert.equal(hm.newKey, 'Dm');
  assert.equal(chordDisplay(song({ key: 'G dur', transpose: 2 }), 'international').newKey, null);
  assert.equal(chordDisplay(song(), 'international').transposed, false);
});

// Rules: the Song view and play mode show the converted text, key chip and panel.
test('the stage shows the song text, the key chip and the panel in the chosen notation', () => {
  assert.match(String(stageSong(song(), 16, { notation: 'international' })), /<span class="chord-line">Bm      Bb<\/span>\nla la la/);
  assert.match(String(stageSong(song(), 16)), /<span class="chord-line">Hm      B<\/span>/);
  assert.match(String(stageSong(song(), 16, { notation: 'german' })), /<span class="chord-line">Hm      B<\/span>/);
  const chordpro = String(stageSong(song({ format: 'chordpro', text: '[H]la [(B)]la [Intro]', notation: 'german' }), 16, { notation: 'international' }));
  assert.match(chordpro, /<span class="chordpro-chord">B<\/span>/);
  assert.match(chordpro, /<span class="chordpro-chord">\(Bb\)<\/span>/);
  assert.match(chordpro, new RegExp(`<span class="chordpro-chord">${MARK}Intro</span></span>`));

  const moved = song({ transpose: 3 });
  assert.equal(text(transposeChip(moved, false, chordDisplay(moved, 'international'))), 'Bm → Dm');
  assert.equal(text(transposeChip(song(), false, chordDisplay(song(), 'international'))), 'Bm');
  assert.equal(text(transposePanel(moved, false, chordDisplay(moved, 'international'))), '−1 Bm → Dm +3 semitones +1 Reset to Bm Done');
  const open = String(songPart(moved, 16, { panel: 'transpose', failed: false }, 'international'));
  assert.match(open, /Reset to Bm/);
  assert.match(open, /<span class="chord-line">Dm      Db<\/span>/);
  // unknown: as written, the plain chip
  assert.equal(String(transposeChip(song({ notation: 'unknown' }), false, chordDisplay(song({ notation: 'unknown' }), 'international'))), '<span class="key-chip">Hm</span>');
});

// Rule: the marks of unreadable chords stay; a chord converted to a name that would be
// ambiguous in the song's notation (B → Bb in a german song) is not marked.
test('unreadable chords are marked as written, converted chords are not', () => {
  const shown = String(stageSong(song({ text: 'B    Bb   H' }), 16, { notation: 'international' }));
  assert.match(shown, new RegExp(`<span class="chord-line">Bb   ${MARK}Bb</span>   B</span>`));
  const chordpro = String(stageSong(song({ format: 'chordpro', text: '[B]la [Bb]la' }), 16, { notation: 'international' }));
  assert.match(chordpro, /<span class="chordpro-chord">Bb<\/span>/);
  assert.match(chordpro, new RegExp(`<span class="chordpro-chord">${MARK}Bb</span></span>`));
});

// Rule: the unreadable chords panel lists the chords as written.
test('the unreadable chords panel lists the chords as written', () => {
  const markup = String(songPart(song({ text: 'B  Bb' }), 16, { panel: 'unreadable', failed: false }, 'international'));
  assert.match(markup, /<ul class="unreadable-panel__list"><li class="unreadable-panel__item">Bb<\/li><\/ul>/);
  assert.match(markup, new RegExp(`<span class="chord-line">Bb ${MARK}Bb</span></span>`));
});

// Rule: every list shows the key in the chosen notation, without the transposition.
test('the lists show the key chip in the chosen notation', () => {
  const listed = [song({ transpose: 3 })];
  const chip = /<span class="key-chip">([^<]*)<\/span>/;
  assert.equal(chip.exec(String(songList(listed, listed, 'international')))?.[1], 'Bm');
  assert.equal(chip.exec(String(songList(listed, listed)))?.[1], 'Hm');
  const setlist = { id: 'l1', name: 'Gig', songIds: ['s1'], createdAt: '', updatedAt: '' };
  assert.equal(chip.exec(String(setlistView({ setlist, songs: listed, notation: 'international' })))?.[1], 'Bm');
  assert.equal(chip.exec(String(pickerSongList(listed, listed, new Set(), 'international')))?.[1], 'Bm');
  assert.equal(chip.exec(String(exportSongList(listed, listed, new Set(), 'international')))?.[1], 'Bm');
  const international = [song({ key: 'Bb', notation: 'international' })];
  assert.equal(chip.exec(String(songList(international, international, 'german')))?.[1], 'B');
});

// Rule (T-089): German spelled names are shown as written with As written and in songs
// with the notation unknown; with International or German they are written with b and
// #, the rest stays; nothing else applies to them (Ais stays A# with German).
test('German spelled names are written with b and # with International or German', () => {
  const examples = { Es: 'Eb', As: 'Ab', Des: 'Db', Ges: 'Gb', Cis: 'C#', Fis: 'F#', Gis: 'G#', Dis: 'D#', Ais: 'A#', Fismi7: 'F#mi7', 'Gis/Dis': 'G#/D#', '(As)': '(Ab)', Esmaj7: 'Ebmaj7' };
  for (const [word, shown] of Object.entries(examples)) {
    for (const chosen of /** @type {const} */ (['international', 'german'])) {
      assert.equal(convertChord(word, 'german', chosen), shown, `${word} german → ${chosen}`);
      assert.equal(convertChord(word, 'international', chosen), shown, `${word} international → ${chosen}`);
    }
  }
  assert.equal(convertChord('H/Fis', 'german', 'german'), 'H/F#');
  assert.equal(convertChord('H/Fis', 'german', 'international'), 'B/F#');
  assert.equal(convertChord('B/Fis', 'international', 'german'), 'H/F#');
  assert.equal(convertChord('B/Fis', 'german', 'international'), 'Bb/F#');
});

test('German spelled names are shown as written with As written or in a song with the notation unknown', () => {
  for (const word of ['Es', 'Fismi7', 'Gis/Dis', '(As)']) {
    for (const notation of ['international', 'german', 'unknown']) assert.equal(convertChord(word, notation, 'as-written'), word);
    for (const chosen of /** @type {const} */ (['international', 'german'])) assert.equal(convertChord(word, 'unknown', chosen), word);
  }
});

test('a chord line with spelled names keeps its columns, the key chip converts them', () => {
  assert.equal(line('Es    Fis   B', 'german', 'international'), 'Eb    F#    Bb');
  assert.equal(line('Es    Fis   B', 'german', 'german'), 'Eb    F#    B');
  assert.equal(line('Es    Fis   B', 'german', 'as-written'), 'Es    Fis   B');
  assert.equal(shownKey({ key: 'Es', notation: 'international' }, 'german'), 'Eb');
  assert.equal(shownKey({ key: 'Fism', notation: 'german' }, 'as-written'), 'Fism');
});

test('a transposed song with spelled names: moved first, then converted', () => {
  const display = chordDisplay(song({ key: 'Es', text: 'Es  B\nla', transpose: 2 }), 'international');
  assert.equal(display.chord('Es'), 'F');
  assert.equal(display.chord('B'), 'C');
  assert.equal(display.key, 'Eb');
  assert.equal(display.newKey, 'F');
  const asWritten = chordDisplay(song({ key: 'Es', text: 'Es  B\nla', transpose: 2 }), 'as-written');
  assert.equal(asWritten.key, 'Es');
  assert.equal(asWritten.chord('Fis'), 'Ab'); // F major is written with flats
});

// Rule (M202, T-163): ♯ and ♭ count as # and b; a converted chord is written with # and
// b, a chord whose letters do not change is shown as written.
test('converting a chord with ♯ or ♭ writes # and b', () => {
  assert.equal(convertChord('B♭7', 'international', 'german'), 'B7');
  assert.equal(convertChord('E♭/B', 'international', 'german'), 'Eb/H');
  assert.equal(convertChord('F♯m7', 'international', 'german'), 'F♯m7');
  assert.equal(convertChord('H♭', 'german', 'international'), 'H♭'); // ambiguous: as written
  assert.equal(convertChord('B♭', 'german', 'international'), 'B♭'); // ambiguous: as written
  assert.equal(convertChord('B♭', 'international', 'as-written'), 'B♭');
});

test('the shapes of song websites are converted like other chords', () => {
  assert.equal(convertChord('BM7', 'international', 'german'), 'HM7');
  assert.equal(convertChord('B-7(b5)', 'international', 'german'), 'H-7(b5)');
  assert.equal(convertChord('H6/9', 'german', 'international'), 'B6/9');
  assert.equal(convertChord('Hø7/F#', 'german', 'international'), 'Bø7/F#');
});

// Rule (M202, T-173): the forms of the ChordPro chord list are converted like other chords.
test('the forms of the ChordPro chord list are converted like other chords', () => {
  assert.equal(convertChord('Bm7-5/F', 'international', 'german'), 'Hm7-5/F');
  assert.equal(convertChord('B^7', 'international', 'german'), 'H^7');
  assert.equal(convertChord('H7alt', 'german', 'international'), 'B7alt');
});
