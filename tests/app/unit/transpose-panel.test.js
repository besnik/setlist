// Transpose in the Song view and play mode (product spec songs.md, Transpose and
// "Transpose panel (T-098)"): the stored shift and its steps (domain/songs.js), the key
// chip as a button, the panel's labels, the transposed sheets, and the plain chip of the
// lists. What the buttons do (save, focus, Escape) is in e2e/transpose.spec.js.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { songTranspose, stepTranspose } from '../../../app/src/domain/songs.js';
import { chordDisplay } from '../../../app/src/domain/chord-notation.js';
import { keyChip, transposeChip } from '../../../app/src/ui/components/key-chip.js';
import { semitonesText, shiftText, transposePanel } from '../../../app/src/ui/components/transpose-panel.js';
import { stageSong } from '../../../app/src/ui/components/stage-song.js';
import { songList } from '../../../app/src/ui/views/songs-view.js';

const song = (changes = {}) => ({
  id: 's1', title: 'Song', artist: 'Band', key: 'Am', format: 'plain', notation: 'international',
  text: 'Am      C\nla la la', createdAt: '2026-12-01T10:00:00.000Z', updatedAt: '2026-12-01T10:00:00.000Z', ...changes,
});
const text = (markup) => String(markup).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
/** The chip and the panel with the chords as written (the default setting). */
const chip = (shown, open) => transposeChip(shown, open, chordDisplay(shown, 'as-written'));
const panel = (shown, failed) => transposePanel(shown, failed, chordDisplay(shown, 'as-written'));
const panelOf = (changes, failed = false) => String(panel(song(changes), failed));
const resetOf = (changes) => /<button[^>]*data-action="transpose-reset"[^>]*>([^<]*)<\/button>/.exec(panelOf(changes));

// Rule: the transposition is −11…+11; past either end a step gives 0.
test('a step moves one semitone and wraps to 0 past ±11', () => {
  assert.equal(stepTranspose(0, 1), 1);
  assert.equal(stepTranspose(0, -1), -1);
  assert.equal(stepTranspose(10, 1), 11);
  assert.equal(stepTranspose(11, 1), 0);
  assert.equal(stepTranspose(-11, -1), 0);
  assert.equal(stepTranspose(-11, 1), -10);
});

// Rule: a missing or bad value counts as 0.
test('songTranspose counts a missing or bad value as 0', () => {
  assert.equal(songTranspose(3), 3);
  assert.equal(songTranspose(-11), -11);
  for (const bad of [undefined, null, 12, -12, 0.5, '2', Number.NaN]) assert.equal(songTranspose(bad), 0, String(bad));
});

test('the shift is written with a sign and a real minus', () => {
  assert.equal(shiftText(3), '+3');
  assert.equal(shiftText(-2), '−2');
  assert.equal(semitonesText(0), 'original key');
  assert.equal(semitonesText(1), '+1 semitone');
  assert.equal(semitonesText(-1), '−1 semitone');
  assert.equal(semitonesText(-11), '−11 semitones');
});

// Rules: the key chip is a button with a down arrow (turned up by CSS while open; T-151); transposed "<original> → <new>" with an
// outline; a key that is not a chord shows the shift; without a key a pill.
test('the key chip is a button that shows the transposition', () => {
  const plain = String(chip(song(), false));
  assert.match(plain, /<button class="key-chip key-chip--button "[^>]*data-action="toggle-transpose"[^>]*aria-expanded="false" aria-controls="transpose-panel">/);
  assert.equal(text(plain), 'Am');
  assert.match(plain, /<span class="key-chip__arrow" aria-hidden="true"><svg/);
  assert.match(String(chip(song(), true)), /aria-expanded="true"/);
  assert.equal(text(chip(song(), true)), 'Am');

  const moved = String(chip(song({ transpose: 3 }), false));
  assert.match(moved, /key-chip--transposed/);
  assert.match(moved, /<span class="key-chip__from">Am<\/span> → Cm/);
  assert.equal(text(chip(song({ key: 'G dur', transpose: 2 }), false)), 'G dur +2');
  assert.equal(text(chip(song({ key: 'G', transpose: 6 }), false)), 'G → Db');
  assert.equal(text(chip(song({ key: 'H', notation: 'german', transpose: 1 }), false)), 'H → C');

  assert.match(String(chip(song({ key: '' }), false)), /class="pill-button pill-button--plain transpose-pill"/);
  assert.equal(text(chip(song({ key: '' }), false)), 'Transpose');
  assert.equal(text(chip(song({ key: '', transpose: -3 }), false)), '−3');
});

// Rule: a song with the notation `unknown` keeps the plain chip, no pill, no panel.
test('a song with the notation unknown cannot be transposed', () => {
  assert.equal(String(chip(song({ notation: 'unknown', transpose: 3 }), false)), '<span class="key-chip">Am</span>');
  assert.equal(chip(song({ notation: 'unknown', key: '' }), false), '');
  assert.equal(panel(song({ notation: 'unknown' }), false), '');
  // The stored shift is kept but not used: the text as written.
  assert.match(String(stageSong(song({ notation: 'unknown', transpose: 3 }), 16)), /<span class="chord-line">Am      C<\/span>/);
});

// Rules: the result "<original> → <new>" and "+3 semitones"; not transposed the key and
// "original key"; a key that is not a chord or none: the shift line only.
test('the panel shows the result and Reset', () => {
  assert.equal(text(panelOf({ transpose: 3 })), '−1 Am → Cm +3 semitones +1 Reset to Am Done');
  assert.equal(text(panelOf({})), '−1 Am original key +1 Reset to Am Done');
  assert.equal(text(panelOf({ key: 'G dur', transpose: -2 })), '−1 −2 semitones +1 Reset Done');
  assert.equal(text(panelOf({ key: '', transpose: 1 })), '−1 +1 semitone +1 Reset Done');
  assert.match(panelOf({ transpose: 3 }), /aria-label="Transpose down">−1<\/button>/);
  assert.match(panelOf({ transpose: 3 }), /aria-label="Transpose up">\+1<\/button>/);
});

// Rule: Reset is disabled when the song is not transposed.
test('Reset is disabled at 0', () => {
  assert.match(resetOf({})[0], / disabled>/);
  assert.doesNotMatch(resetOf({ transpose: 1 })[0], / disabled>/);
});

// Rule: a failed save shows the failure message of Save fails in the panel.
test('the panel shows the failure message after a failed save', () => {
  assert.match(panelOf({}, true), /class="failure-message transpose-panel__failure" role="alert">Could not save the change/);
  assert.doesNotMatch(panelOf({}, false), /failure-message/);
});

// Rule: the panel opens in the song header, below the artist row (which ends with the
// screen's actions; T-151); closed when not asked for.
test('the panel is in the song header only when open', () => {
  const actions = '<span class="my-action"></span>';
  const open = String(stageSong(song(), 16, { actions, header: { panel: 'transpose', failed: false } }));
  assert.ok(open.indexOf('song-header__meta') < open.indexOf('my-action') && open.indexOf('my-action') < open.indexOf('class="transpose-panel"'));
  assert.doesNotMatch(String(stageSong(song(), 16, { actions })), /class="transpose-panel"/);
});

// Rules (What transposing changes): the sheets show the moved chords; a plain chord
// keeps its column; chordpro brackets move; 0 shows the text as written.
test('the sheets show the transposed chords', () => {
  assert.match(String(stageSong(song({ transpose: 3 }), 16)), /<span class="chord-line">Cm      Eb<\/span>\nla la la/);
  assert.match(String(stageSong(song({ key: 'G', text: 'Bb  Eb', transpose: 0 }), 16)), /<span class="chord-line">Bb  Eb<\/span>/);
  const chordpro = String(stageSong(song({ format: 'chordpro', key: 'G', text: '[G]Ama[(D)]zing', transpose: 2 }), 16));
  assert.match(chordpro, /<span class="chordpro-chord">A<\/span>/);
  assert.match(chordpro, /<span class="chordpro-chord">\(E\)<\/span>/);
});

// Rule: every list keeps the key as written in its plain chip.
test('the song list keeps the key as written', () => {
  const transposed = song({ transpose: 3 });
  const markup = String(songList([transposed], [transposed]));
  assert.match(markup, /<span class="key-chip">Am<\/span>/);
  assert.doesNotMatch(markup, /Cm|toggle-transpose/);
  assert.equal(String(keyChip('Am')), '<span class="key-chip">Am</span>');
});
