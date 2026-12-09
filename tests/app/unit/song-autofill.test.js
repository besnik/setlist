// Autofill of the New song form (product spec songs.md, "Bringing songs in (M011)",
// Autofill): every rule for autofill and pasteIsWholeText — which fields change, which
// never do, the set of filled fields and the order of the changed ones.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { autofill, pasteIsWholeText } from '../../../app/src/domain/song-autofill.js';

const EMPTY = { title: '', artist: '', key: '', format: 'plain', notation: 'german', text: '', source: '', video: '' };
const HEADER = [
  '{title: Amazing Grace}',
  '{artist: Traditional}',
  '{key: G}',
  '{x_notation: international}',
  '{x_source: example.org}',
  '',
  '[G]Amazing [C]grace',
].join('\n');

const run = (fields, { filled = [], byHand = [] } = {}) => {
  const result = autofill({ fields: { ...EMPTY, ...fields }, filled: new Set(filled), byHand: new Set(byHand) });
  return { ...result, filled: [...result.filled].sort() };
};

// Rule: an empty form is filled from the header, the format selected; the changed
// fields come in the form's order.
test('an empty form is filled from the header and the format is selected', () => {
  const { fields, filled, changed } = run({ text: HEADER });
  assert.deepEqual(fields, {
    title: 'Amazing Grace', artist: 'Traditional', key: 'G', format: 'chordpro', notation: 'international',
    text: HEADER, source: 'example.org', video: '',
  });
  assert.deepEqual(changed, ['title', 'artist', 'key', 'format', 'notation', 'source']);
  assert.deepEqual(filled, ['artist', 'format', 'key', 'notation', 'source', 'title']);
});

// Rule: a field the user typed in never changes; an empty one does.
test('a typed field is kept, the empty ones are filled', () => {
  const { fields, changed, filled } = run({ text: HEADER, title: 'My title', key: 'Am' }, { byHand: ['title', 'key'] });
  assert.equal(fields.title, 'My title');
  assert.equal(fields.key, 'Am');
  assert.equal(fields.artist, 'Traditional');
  assert.deepEqual(changed, ['artist', 'format', 'notation', 'source']);
  assert.ok(!filled.includes('title') && !filled.includes('key'));
});

// Rule: a field that only has spaces counts as empty; a field emptied by hand is empty.
test('an empty field is filled also when the user typed and removed a text', () => {
  assert.equal(run({ text: HEADER, title: '  ' }, { byHand: ['title'] }).fields.title, 'Amazing Grace');
  assert.equal(run({ text: HEADER, artist: '' }, { byHand: ['artist'] }).fields.artist, 'Traditional');
});

// Rule: a format or a notation chosen by hand never changes; the defaults do.
test('a format or a notation chosen by hand is kept', () => {
  const chosen = run({ text: HEADER, format: 'plain', notation: 'unknown' }, { byHand: ['format', 'notation'] });
  assert.equal(chosen.fields.format, 'plain');
  assert.equal(chosen.fields.notation, 'unknown');
  assert.deepEqual(chosen.changed, ['title', 'artist', 'key', 'source']);
  // Chosen by hand even when the choice is the default value.
  assert.equal(run({ text: HEADER }, { byHand: ['notation'] }).fields.notation, 'german');
});

// Rule: fields filled by autofill earlier are refreshed by a new paste.
test('a second text refreshes the fields autofill filled', () => {
  const first = run({ text: HEADER });
  const second = '{title: Other}\n{x_notation: unknown}\nla la';
  const { fields, changed } = run({ ...first.fields, text: second }, { filled: first.filled });
  assert.equal(fields.title, 'Other');
  assert.equal(fields.notation, 'unknown');
  // No value in the header: the field stays as it is (and still counts as filled).
  assert.equal(fields.artist, 'Traditional');
  assert.equal(fields.format, 'chordpro');
  assert.deepEqual(changed, ['title', 'notation']);
});

// Rule: a field with the same value does not count as changed.
test('the same text again changes nothing', () => {
  const first = run({ text: HEADER });
  const again = run(first.fields, { filled: first.filled });
  assert.deepEqual(again.changed, []);
  assert.deepEqual(again.fields, first.fields);
  assert.deepEqual(again.filled, first.filled);
});

// Rules: a text without a header fills nothing; the format alone is selected by a chord.
test('a text without a header fills only what it gives', () => {
  assert.deepEqual(run({ text: 'G   C\nla la' }).changed, []);
  assert.deepEqual(run({ text: '[Verse 1]\nla la' }).changed, []);
  const chords = run({ text: '[G]la [C]la' });
  assert.deepEqual(chords.changed, ['format']);
  assert.deepEqual(chords.filled, ['format']);
});

// Rule: autofill never touches the text or the video.
test('the text and the video stay as they are', () => {
  const { fields } = run({ text: HEADER, video: 'https://youtu.be/abcdefghijk' });
  assert.equal(fields.text, HEADER);
  assert.equal(fields.video, 'https://youtu.be/abcdefghijk');
});

// Rule: the input is not changed.
test('the input is left as it was', () => {
  const fields = { ...EMPTY, text: HEADER };
  const filled = new Set();
  autofill({ fields, filled, byHand: new Set() });
  assert.equal(fields.title, '');
  assert.equal(filled.size, 0);
});

// Rule: autofill runs when the pasted text becomes the whole text of the field.
test('a paste is the whole text when nothing but spaces stays around it', () => {
  assert.equal(pasteIsWholeText('', 0, 0), true);
  assert.equal(pasteIsWholeText(' \n\t', 1, 1), true);
  assert.equal(pasteIsWholeText('old song', 0, 8), true);
  assert.equal(pasteIsWholeText('\nold song\n', 1, 9), true);
  assert.equal(pasteIsWholeText('old song', 8, 8), false);
  assert.equal(pasteIsWholeText('old song', 0, 3), false);
  assert.equal(pasteIsWholeText('old song', 4, 8), false);
});
