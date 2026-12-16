// Unit tests of the song report (tools/song-report.js): what the summary of a song text
// says, that it holds no lyrics, and how a file is decoded.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decode, summarize } from '../../tools/song-report.js';

test('a ChordPro text: format, header, directives, sections and chords', () => {
  const summary = summarize('{title: Secret title}\n{key: Am}\n{soc}\n[Am]Hidden [G]words\n{eoc}\n{c: Intro}\n');
  assert.equal(summary.format, 'chordpro');
  assert.deepEqual(summary.header, { fields: ['key', 'title'], key: 'Am' });
  assert.deepEqual(summary.directives, { c: 1, eoc: 1, key: 1, soc: 1, title: 1 });
  assert.deepEqual(summary.sections, { chorus: 1 });
  assert.deepEqual(summary.chords, ['Am', 'G']);
  assert.equal(summary.chordLines, 1);
});

test('a chords-over-lyrics text: chord lines, near-misses and directives shown as lyrics', () => {
  const summary = summarize('Am   G\nHidden words\nNote: Am G\n{c: Intro}\n');
  assert.equal(summary.format, 'plain');
  assert.equal(summary.chordLines, 1);
  assert.deepEqual(summary.nearChordLines, [3]);
  assert.deepEqual(summary.lyricBraceLines, [4]);
});

test('unreadable chords are listed for the default and the international notation', () => {
  const summary = summarize('[H7]Hidden [Bb]words [CΔ7]x');
  assert.deepEqual(summary.unreadable, { german: ['Bb', 'CΔ7'], international: ['H7', 'CΔ7'] });
});

// Rule: the summary holds no lyrics — nothing of the text outside chords and directive names.
test('the summary holds no word of the lyrics, the title or the comments', () => {
  const text = '{title: Secret title}\n{c: Private comment}\n[Am]Hidden [G]words\nSecret lyrics below\n';
  assert.doesNotMatch(JSON.stringify(summarize(text)), /secret|hidden|words|private|lyrics/i);
});

test('line ends and the byte order mark', () => {
  assert.equal(summarize('G\r\nlorem\r\n').eol, 'CRLF');
  assert.equal(summarize('G\rlorem\r').eol, 'CR');
  assert.equal(summarize('G\nlorem\r\n').eol, 'mixed');
  assert.equal(summarize('﻿G\nlorem').bom, true);
});

test('a file is read as UTF-8, else as Windows-1250', () => {
  assert.equal(decode(Buffer.from('Šíp', 'utf8')), 'Šíp');
  assert.equal(decode(Buffer.from([0x8a, 0xed, 0x70])), 'Šíp');
});
