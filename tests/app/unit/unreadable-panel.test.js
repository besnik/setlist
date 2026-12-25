// Chords the app cannot read in the Song view and play mode (product spec songs.md,
// "Chords the app cannot read" and "Unreadable chords (T-101)"): the marks in both
// sheets, the warning chip and the panel's content. What the buttons do (switch, focus,
// Escape) is in e2e/unreadable-chords.spec.js.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stageSong } from '../../../app/src/ui/components/stage-song.js';
import { songPart } from '../../../app/src/ui/views/song-view.js';
import { unreadableReport } from '../../../app/src/domain/unreadable-chords.js';
import { unreadablePanel } from '../../../app/src/ui/components/unreadable-panel.js';

const song = (changes = {}) => ({
  id: 's1', title: 'Song', artist: 'Band', key: 'E', format: 'plain', notation: 'international',
  text: 'E      H7\nla la la', createdAt: '2026-12-01T10:00:00.000Z', updatedAt: '2026-12-01T10:00:00.000Z', ...changes,
});
const text = (markup) => String(markup).replace(/<[^>]*>/g, ' ').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
const MARK = '<span class="unreadable-chord" title="Can&#39;t be transposed">';
const panelOf = (changes, failed = false) => {
  const shown = song(changes);
  return String(unreadablePanel(shown, unreadableReport(shown), failed));
};
const OPEN = { panel: 'unreadable', failed: false };

// Rule: marked whether transposed or not; the spaces of a plain chord line stay.
test('a plain sheet marks the unreadable chords in place', () => {
  assert.match(String(stageSong(song(), 16)), new RegExp(`<span class="chord-line">E      ${MARK}H7</span></span>`));
  assert.match(String(stageSong(song({ transpose: 2 }), 16)), new RegExp(`<span class="chord-line">F#     ${MARK}H7</span></span>`));
  assert.match(String(stageSong(song({ text: 'E  |  (H7)  x2' }), 16)), new RegExp(`E  \\|  ${MARK}\\(H7\\)</span>  x2`));
});

test('a chordpro sheet marks the unreadable brackets', () => {
  const markup = String(stageSong(song({ format: 'chordpro', text: '[Intro]\n[E]Ama[H7]zing [|] [CΔ7]', transpose: 2 }), 16));
  assert.match(markup, new RegExp(`<span class="chordpro-chord">${MARK}Intro</span></span>`));
  assert.match(markup, new RegExp(`<span class="chordpro-chord">${MARK}H7</span></span>`));
  assert.match(markup, new RegExp(`<span class="chordpro-chord">${MARK}CΔ7</span></span>`));
  assert.match(markup, /<span class="chordpro-chord">F#<\/span>/);
  assert.match(markup, /<span class="chordpro-chord">\|<\/span>/);
});

// Rule: nothing is marked in a song with the notation unknown.
test('a song with the notation unknown is not marked and has no chip', () => {
  const markup = String(songPart(song({ notation: 'unknown' }), 16));
  assert.doesNotMatch(markup, /unreadable/);
});

// Rule: the warning chip follows the key chip in the Song view only; play mode marks only.
test('the warning chip is in the Song view after the key chip, not in play mode', () => {
  const markup = String(songPart(song({ text: 'E  H7  E/H  H7' }), 16));
  assert.ok(markup.indexOf('toggle-transpose') < markup.indexOf('toggle-unreadable'));
  assert.match(markup, /aria-label="Chords that can&#39;t be transposed: 2" aria-expanded="false" aria-controls="unreadable-panel"/);
  assert.match(markup, /<span>2<\/span><\/button>/);
  const play = String(stageSong(song(), 16));
  assert.doesNotMatch(play, /toggle-unreadable|unreadable-panel/);
  assert.match(play, /unreadable-chord/);
  assert.doesNotMatch(String(songPart(song({ text: 'E A' }), 16)), /toggle-unreadable/);
});

// Rule: the chip opens the panel below the artist row (with Add to setlist at its end;
// T-151); never with the transpose panel.
test('the panel is in the header only when open', () => {
  const open = String(songPart(song(), 16, OPEN));
  assert.ok(open.indexOf('song-header__meta') < open.indexOf('add-to-setlist') && open.indexOf('add-to-setlist') < open.indexOf('class="unreadable-panel"'));
  assert.match(open, /unreadable-chip unreadable-chip--open/);
  assert.match(open, /aria-expanded="true" aria-controls="unreadable-panel"/);
  assert.doesNotMatch(open, /class="transpose-panel"/);
  assert.doesNotMatch(String(songPart(song(), 16)), /class="unreadable-panel"/);
});

// Rules: heading, list, hint by the reason, switch only when it fixes everything.
test('the panel lists the chords and offers the switch when it fixes everything', () => {
  assert.equal(text(panelOf({ text: 'E  H7  E/H  H7' })), "2 chords can't be transposed H7 E/H In International notation H is not a note name. Switch to German Edit song");
  assert.match(panelOf({}), /data-action="switch-notation"\s+data-notation="german"/);
  assert.match(panelOf({}), /href="#\/song\/s1\/edit"/);
  assert.equal(text(panelOf({ notation: 'german', key: 'F', text: 'F  Bb' })), "1 chord can't be transposed Bb In German notation B already means B flat. Switch to International Edit song");
});

test('without the switch the hint asks to fix them in Edit', () => {
  assert.equal(text(panelOf({ format: 'chordpro', text: '[CΔ7]la [Intro]' })), "2 chords can't be transposed CΔ7 Intro The app doesn't know these chords. Fix them in Edit. Edit song");
  assert.equal(text(panelOf({ text: 'H7  Bb' })), "1 chord can't be transposed H7 In International notation H is not a note name. Fix them in Edit. Edit song");
});

// Rule: an ambiguous key is one more item, listed last.
test('an ambiguous key is listed last', () => {
  assert.equal(text(panelOf({ key: 'H', text: 'H7 E' })), "2 chords can't be transposed H7 Key H In International notation H is not a note name. Switch to German Edit song");
});

// Rule: a failed switch shows the failure message of Save fails.
test('a failed switch shows the failure message', () => {
  assert.match(panelOf({}, true), /role="alert"/);
  assert.doesNotMatch(panelOf({}), /role="alert"/);
});

test('chord text is escaped', () => {
  const markup = String(songPart(song({ format: 'chordpro', text: '[<b>x</b>]la' }), 16, OPEN));
  assert.doesNotMatch(markup, /<b>x/);
  assert.match(markup, /&lt;b&gt;x&lt;\/b&gt;/);
});
