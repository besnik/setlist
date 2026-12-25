// Start block of the New song form (product spec songs.md, "Bringing songs in (M011)":
// Start block, Autofill, Undo paste, Paste from clipboard; UX "Start block of the New
// song form"): the two states, the one status element, the status texts, the Replace
// question and the add form only.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CLIPBOARD_STATUS, autofillStatus, partsKey, startBlock, startBlockParts } from '../../../app/src/ui/components/start-block.js';
import { songFormView } from '../../../app/src/ui/views/song-form-view.js';

const EMPTY = { title: '', artist: '', key: '', tags: [], privateNote: '', format: 'plain', notation: 'german', text: '', source: '', video: '' };
// The block without its AI prompt window (its own words and status: ai-prompt.test.js).
const block = (state) => String(startBlock({ text: '', status: '', undo: false, ...state }))
  .replace(/<dialog[^>]*id="ai-prompt-dialog"[\s\S]*?<\/dialog>/, '');

// Rule (Start block): an empty Text shows the paste area.
test('an empty text shows the paste area', () => {
  for (const text of ['', ' \n\t\n']) {
    const markup = block({ text });
    assert.match(markup, /class="start-block start-block--paste"/);
    assert.match(markup, /<h2 class="start-block__heading">Paste a song<\/h2>/);
    assert.match(markup, /Copy a ChordPro text, then paste it here\. The fields fill in by themselves\./);
    assert.match(markup, /or fill in the song by hand/);
    assert.match(markup, /<button class="pill-button pill-button--accent start-block__paste" type="button" data-action="paste-clipboard">Paste from clipboard<\/button>/);
    assert.doesNotMatch(markup, /Undo paste|Paste again/);
  }
});

// Rules (Start block, Paste from clipboard): the result line offers Paste again when
// it does not offer Undo paste; it opens the Replace question.
test('the result line offers Paste again without Undo paste', () => {
  const markup = block({ text: 'la', status: 'Song text in the form.' });
  assert.match(markup, /<button class="start-block__link" type="button" data-action="paste-clipboard" aria-haspopup="dialog" aria-controls="replace-text-dialog">Paste again<\/button>/);
  assert.doesNotMatch(markup, /Undo paste|Paste from clipboard/);
  assert.doesNotMatch(block({ text: 'la', undo: true }), /Paste again/);
});

// Rule (Paste from clipboard): the question, Cancel (the safe choice) first.
test('the block holds the Replace the text? question', () => {
  const markup = block({});
  assert.match(markup, /<dialog[^>]*id="replace-text-dialog"/);
  assert.match(markup, /Replace the text\?/);
  assert.match(markup, /The song text you have will be replaced by the pasted one\./);
  assert.ok(markup.indexOf('>Cancel<') < markup.indexOf('>Replace<'));
});

// Rule (Paste from clipboard): the messages when nothing is pasted.
test('the clipboard messages', () => {
  assert.equal(CLIPBOARD_STATUS.empty(), 'The clipboard is empty. Copy the song text first.');
  assert.equal(CLIPBOARD_STATUS.failed(), 'The clipboard was not pasted. Tap again, or paste the text into the Text field.');
});

// The parts change only with the state of the block and its link.
test('the parts key follows the state and the link', () => {
  assert.equal(partsKey({ text: ' \n', undo: true }), 'paste');
  assert.equal(partsKey({ text: 'la', undo: true }), 'undo');
  assert.equal(partsKey({ text: 'la', undo: false }), 'again');
});

// Rules (Start block, Undo paste): a text shows the result line, Undo paste only when offered.
test('a text shows the result line with Undo paste when offered', () => {
  const markup = block({ text: 'la', status: 'Text pasted. Nothing to fill in.', undo: true });
  assert.match(markup, /class="start-block start-block--result"/);
  assert.match(markup, />Text pasted\. Nothing to fill in\.<\/p>/);
  assert.match(markup, /<button class="start-block__link" type="button" data-action="undo-paste">Undo paste<\/button>/);
  assert.doesNotMatch(markup, /Paste a song|by hand/);
  assert.doesNotMatch(block({ text: 'la', status: 'x' }), /Undo paste/);
});

// Rule (Autofill): one polite status element in both states.
test('the status is one polite live region in both states', () => {
  for (const text of ['', 'la']) {
    const statuses = block({ text, status: 'Hello' }).match(/<p [^>]*role="status"[^>]*>/g);
    assert.equal(statuses.length, 1);
    assert.match(statuses[0], /id="start-block-status"/);
    assert.match(statuses[0], /aria-live="polite"/);
  }
});

// Rule (Security): the status is text.
test('the status is escaped', () => {
  assert.match(block({ status: '<img src=x>' }), /&lt;img src=x&gt;/);
});

// Rule (Autofill): the changed fields in the form's order, or nothing to fill in.
test('the status names the changed fields', () => {
  assert.equal(autofillStatus(['title', 'artist', 'key', 'format', 'notation', 'source']), 'Text pasted. Filled in: Title, Artist, Key, Format, Notation, Source.');
  assert.equal(autofillStatus(['format']), 'Text pasted. Filled in: Format.');
  assert.equal(autofillStatus([]), 'Text pasted. Nothing to fill in.');
});

// Rule (import-export.md, A song text, M202): a song text from Import file has its own words.
test('the status after a song text from Import file says the text came from the file', () => {
  assert.equal(autofillStatus(['title', 'artist', 'format'], 'file'), 'Text from the file. Filled in: Title, Artist, Format.');
  assert.equal(autofillStatus([], 'file'), 'Text from the file. Nothing to fill in.');
});

// The parts around the status are those of the whole block.
test('the parts are those of the whole block', () => {
  const parts = startBlockParts({ text: 'la', status: '', undo: true });
  assert.equal(parts.head, '');
  assert.match(String(parts.tail), /Undo paste/);
});

// Rule (Autofill): the add form marks the fields filled from the text "from text"; the
// mark of every other field is there but hidden; the edit form has no marks.
test('the fields filled from the text are marked "from text"', () => {
  const view = (state) => String(songFormView({ heading: 'New song', song: null, fields: EMPTY, errors: [], failure: null, ...state }));
  const add = view({ start: { status: '', undo: true, filled: ['title', 'format'] } });
  assert.match(add, /<input class="text-field" id="song-title"[^>]*aria-describedby="song-title-from-text"/);
  assert.match(add, /<p class="song-form__from-text" id="song-title-from-text" >from text<\/p>/);
  assert.match(add, /<p class="song-form__from-text" id="song-artist-from-text" hidden>from text<\/p>/);
  assert.match(add, /id="song-format" role="radiogroup" aria-labelledby="song-format-label"\s+aria-describedby="song-format-from-text"/);
  assert.equal((add.match(/song-form__field--filled/g) ?? []).length, 2);
  assert.equal((add.match(/class="song-form__from-text"/g) ?? []).length, 6);
  assert.doesNotMatch(view({}), /from-text|field--filled/);
});

// Rule (Start block): the block begins the add form only, above the Title field.
test('the block is in the add form only, above the Title', () => {
  const view = (state) => String(songFormView({ heading: 'New song', song: null, fields: EMPTY, errors: [], failure: null, ...state }));
  const add = view({ start: { status: '', undo: false, filled: [] } });
  assert.ok(add.indexOf('id="start-block"') < add.indexOf('for="song-title"'));
  assert.ok(add.indexOf('class="song-form"') < add.indexOf('id="start-block"'));
  assert.doesNotMatch(view({}), /start-block/);
});
