// Header of a ChordPro text (product spec songs.md, "Bringing songs in (M011)",
// Header of a ChordPro text; docs/product/chordpro-contract.md): every rule for
// readSongHeader and detectFormat, and the example of the contract.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { detectFormat, readSongHeader } from '../../../app/src/domain/song-header.js';

const read = (...lines) => readSongHeader(lines.join('\n'));
const format = (...lines) => detectFormat(lines.join('\n'));

// The example of the contract, read from the document itself, so the two cannot drift.
async function contractExample() {
  const contract = await readFile(new URL('../../../docs/product/chordpro-contract.md', import.meta.url), 'utf8');
  const example = /## Example\s+```\n([\s\S]*?)```/.exec(contract);
  assert.ok(example, 'the contract has an example code block');
  return example[1];
}

test('the example of the contract fills every field and is ChordPro', async () => {
  const text = await contractExample();
  assert.deepEqual(readSongHeader(text), {
    title: 'Amazing Grace', artist: 'Traditional', key: 'G', notation: 'international', source: 'example.org',
  });
  assert.equal(detectFormat(text), 'chordpro');
});

// Rule: the directives of the table map to the fields; values as written.
test('each header directive fills its field with the value as written', () => {
  assert.deepEqual(read('{title: Tichá noc}'), { title: 'Tichá noc' });
  assert.deepEqual(read('{artist: Franz Xaver Gruber}'), { artist: 'Franz Xaver Gruber' });
  assert.deepEqual(read('{key: F#m}'), { key: 'F#m' });
  assert.deepEqual(read('{x_source: akordy.sk}'), { source: 'akordy.sk' });
  assert.deepEqual(read('{title: AC/DC: Live — 1991 {x}}'), { title: 'AC/DC: Live — 1991 {x}' });
});

test('{t} is the title', () => {
  assert.deepEqual(read('{t: Amazing Grace}'), { title: 'Amazing Grace' });
});

// Rule: the name ignores letter case; spaces around the name and the value are ignored.
test('the name ignores letter case and spaces around name and value are ignored', () => {
  assert.deepEqual(read('{Title: A}', '{ARTIST:B}', '  {  key  :   Am  }  ', '{X_Source: example.org }'), {
    title: 'A', artist: 'B', key: 'Am', source: 'example.org',
  });
});

test('x_notation is german, international or unknown, letter case ignored', () => {
  assert.deepEqual(read('{x_notation: german}'), { notation: 'german' });
  assert.deepEqual(read('{x_notation: International}'), { notation: 'international' });
  assert.deepEqual(read('{X_NOTATION: UNKNOWN}'), { notation: 'unknown' });
  for (const value of ['english', 'slovak', 'h', 'german international', '1']) {
    assert.deepEqual(read(`{x_notation: ${value}}`), {}, value);
  }
});

// Rule: the first line with a directive counts; a later one of the same name is ignored.
test('the first directive of a field counts, a later one is ignored', () => {
  assert.deepEqual(read('{title: First}', '{title: Second}'), { title: 'First' });
  assert.deepEqual(read('{t: Short}', '{title: Long}'), { title: 'Short' });
  assert.deepEqual(read('{key:}', '{key: G}'), {});
  assert.deepEqual(read('{x_notation: english}', '{x_notation: german}'), {});
});

test('a directive anywhere in the text counts', () => {
  assert.deepEqual(read('[G]Amazing grace', '', '{artist: Traditional}'), { artist: 'Traditional' });
});

// Rule: an empty value gives no field; no maximum is checked here.
test('an empty value gives no field', () => {
  assert.deepEqual(read('{title:}', '{artist: }', '{key}', '{x_source:   }', '{x_notation:}'), {});
});

test('a too long value is kept whole', () => {
  const title = 'x'.repeat(500);
  assert.deepEqual(read(`{title: ${title}}`), { title });
});

// Rule: no header directives, or other directives, give no field.
test('a text without header directives gives no field', () => {
  assert.deepEqual(readSongHeader(''), {});
  assert.deepEqual(read('[G]Amazing grace', 'Am      C', 'Lyrics only'), {});
  assert.deepEqual(read('{subtitle: Live}', '{capo: 2}', '{x_video: https://youtu.be/x}', '{composer: X}', '{constructor: X}'), {});
});

test('a header directive must be a line of its own', () => {
  assert.deepEqual(read('Title is {title: X} here', '# {key: G}', '{title X}'), {});
});

test('Windows and old Mac line breaks are read', () => {
  assert.deepEqual(readSongHeader('{title: A}\r\n{artist: B}\r{key: C}\r\n'), { title: 'A', artist: 'B', key: 'C' });
});

// Rule: the format is chordpro for a chord in square brackets or a header directive.
test('a chord in square brackets makes the text ChordPro', () => {
  for (const chord of ['G', 'Am7', 'F#m/C#', '(D)', 'H7', 'Bb', 'Ami', 'Es', 'Fismi7']) {
    assert.equal(format('Lyrics', `a [${chord}]word`), 'chordpro', chord);
  }
});

test('a header directive makes the text ChordPro, also with an empty value', () => {
  for (const directive of ['{title: A}', '{t: A}', '{artist: B}', '{key: G}', '{x_notation: german}', '{x_source: a.sk}', '{key:}', '{x_notation: english}']) {
    assert.equal(format('Lyrics only', directive), 'chordpro', directive);
  }
});

test('brackets without a chord do not make the text ChordPro', () => {
  assert.equal(format('[Verse 1]', 'Lyrics', '[Refrén]', '[x2]', '[N.C.]', '[%]', '[]', '[CΔ7]', '[am]'), null);
  assert.equal(format('[G', 'and]'), null, 'a chord does not span lines');
});

test('other directives do not make the text ChordPro', () => {
  assert.equal(format('{start_of_verse}', 'Lyrics', '{end_of_verse}', '{comment: Capo 2}', '{x_video: x}'), null);
});

test('a text without chords or header is never detected as plain', () => {
  assert.equal(detectFormat(''), null);
  assert.equal(format('G       C', 'Amazing grace'), null);
});

test('a chord among other brackets is found', () => {
  assert.equal(format('[Verse 1] [G]Amazing'), 'chordpro');
  assert.equal(format('[[G]]'), 'chordpro');
});

// Rule (M202, ChordPro 6): {meta: <name> <value>} counts as {<name>: <value>}.
test('{meta: name value} fills the field of the directive of that name', () => {
  assert.deepEqual(read('{meta: artist Robert Plant}'), { artist: 'Robert Plant' });
  assert.deepEqual(read('{meta: title Lorem Ipsum}', '{meta: key Am}'), { title: 'Lorem Ipsum', key: 'Am' });
  assert.deepEqual(read('{meta: t Short}'), { title: 'Short' });
  assert.deepEqual(read('{meta: x_source akordy.sk}', '{meta: x_notation German}'), { source: 'akordy.sk', notation: 'german' });
});

test('{meta} ignores letter case and takes any number of spaces between name and value', () => {
  assert.deepEqual(read('{Meta:   ARTIST    Dolor Amet  }'), { artist: 'Dolor Amet' });
});

test('the first directive of a field counts, whichever form it has', () => {
  assert.deepEqual(read('{artist: First}', '{meta: artist Second}'), { artist: 'First' });
  assert.deepEqual(read('{meta: artist First}', '{artist: Second}'), { artist: 'First' });
  assert.deepEqual(read('{meta: artist}', '{artist: Second}'), {});
});

test('{meta} with another name, no name or no value gives no field', () => {
  assert.deepEqual(read('{meta: album Lorem}', '{meta: capo 2}', '{meta:}', '{meta: }', '{meta: artist}'), {});
});

test('a {meta} header directive makes the text ChordPro, one with another name does not', () => {
  assert.equal(format('{meta: artist Dolor}'), 'chordpro');
  assert.equal(format('{meta: artist}'), 'chordpro');
  assert.equal(format('{meta: album Lorem}'), null);
});
