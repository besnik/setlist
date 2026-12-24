// Song form view (product spec songs.md, "Manage songs (M005)": Song form, Help next
// to a field, Save fails, Security): the pure markup of the add form — fields in
// order with their values escaped, the radio states, the messages, the help texts,
// the text kept as written (also a leading empty line) and no cut-off of typing.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { idLine, songFormView } from '../../../app/src/ui/views/song-form-view.js';

const EMPTY = { title: '', artist: '', key: '', tags: [], privateNote: '', format: 'plain', notation: 'german', text: '', source: '', video: '' };
const form = (state = {}) => String(songFormView({ heading: 'New song', song: null, fields: EMPTY, errors: [], failure: null, ...state }));
const ATTACK = '"><img src=x onerror=alert(1)>';

// Rule (Song form): the fields in the order of the spec, with Cancel, the heading and Save.
test('the add form shows its bar and the fields in order', () => {
  const markup = form();
  assert.match(markup, /data-action="cancel">Cancel<\/button>\s*<h1 class="form-bar__heading">New song<\/h1>\s*<button[^>]*data-action="save">Save<\/button>/);
  const labels = [...markup.matchAll(/class="field-label"[^>]*>([^<]+)</g)].map((match) => match[1]);
  assert.deepEqual(labels, ['Title', 'Artist', 'Key', 'Tags', 'Format', 'Notation', 'Text', 'Private note', 'Source', 'Video']);
  assert.doesNotMatch(markup, /failure-message|field-message|aria-invalid="true"/);
});

// Rules (Add, Song form): a new song starts with `plain` and `german`; only the
// allowed values can be chosen, with the labels of the spec.
test('the radio choices offer the allowed values and check the current ones', () => {
  const choices = (markup) => [...markup.matchAll(/<input type="radio" name="(\w+)" value="(\w+)" ?(checked)?>\s*<span>([^<]+)</g)]
    .map(([, name, value, checked, label]) => `${name}:${value}${checked ? '*' : ''} ${label}`);
  assert.deepEqual(choices(form()), [
    'format:plain* Chords over lyrics',
    'format:chordpro ChordPro',
    'notation:international International — B, Bb',
    'notation:german* German — H, B',
    'notation:unknown Not sure — chords shown as written',
  ]);
  const unknown = choices(form({ fields: { ...EMPTY, format: 'chordpro', notation: 'unknown' } }));
  assert.deepEqual(unknown.filter((choice) => choice.includes('*')), ['format:chordpro* ChordPro', 'notation:unknown* Not sure — chords shown as written']);
});

// Rules (Song form, Security): values are shown as typed, escaped; typing is never cut off.
test('the values are escaped and nothing limits typing', () => {
  const fields = { title: ATTACK, artist: ATTACK, key: ATTACK, tags: [ATTACK], privateNote: `</textarea>${ATTACK}`, format: 'plain', notation: 'german', text: `</textarea>${ATTACK}`, source: ATTACK, video: ATTACK };
  const markup = form({ fields });
  assert.doesNotMatch(markup, /<img|<\/textarea><img/);
  assert.equal(markup.match(/value="&quot;&gt;&lt;img src=x onerror=alert\(1\)&gt;"/g).length, 5);
  assert.match(markup, />\n&lt;\/textarea&gt;&quot;&gt;&lt;img src=x onerror=alert\(1\)&gt;<\/textarea>/);
  assert.doesNotMatch(markup, /maxlength/);
});

// Rule (Song form): the text is kept exactly as written. The HTML parser drops one
// line break right after <textarea>, so the view writes one there.
test('the text area keeps a leading empty line', () => {
  const markup = form({ fields: { ...EMPTY, text: '\n\nG\nla\n\n' } });
  assert.match(markup, /<textarea[^>]*>\n\n\nG\nla\n\n<\/textarea>/);
});

// Rules (Song form): the text, key, source and video are typed as written; the text
// area is monospaced in its stylesheet and does not wrap lines. The video offers the
// keyboard for web addresses; it is a text input, so the browser does not check it.
test('text, key, source and video are not corrected', () => {
  const markup = form();
  assert.match(markup, /<input class="text-field" id="song-video" type="text"[^>]*inputmode="url"/);
  for (const id of ['song-key', 'song-source']) assert.match(markup, new RegExp(`id="${id}"[^>]*inputmode="text"`), id);
  for (const id of ['song-key', 'song-source', 'song-video']) {
    assert.match(markup, new RegExp(`id="${id}"[^>]*autocapitalize="off" autocorrect="off" spellcheck="false"`), id);
  }
  assert.match(markup, /<textarea[^>]*rows="18" wrap="off"[^>]*autocapitalize="off" autocorrect="off" spellcheck="false"/);
  assert.doesNotMatch(markup.match(/<input[^>]*id="song-title"[^>]*>/)[0], /spellcheck|autocapitalize/);
});

// Rules (Song form): a field with a problem is marked and its message shown below it.
test('a field with a problem shows its message', () => {
  const markup = form({ errors: [{ field: 'title', message: 'Enter a title.' }, { field: 'key', message: 'Too long: 21 characters, at most 20.' }] });
  assert.match(markup, /id="song-title"[^>]*aria-invalid="true" aria-describedby="song-title-message">\s*<p class="field-message" id="song-title-message">Enter a title\.<\/p>/);
  assert.match(markup, /<p class="field-message" id="song-key-message">Too long: 21 characters, at most 20\.<\/p>/);
  assert.match(markup, /id="song-artist"[^>]*aria-invalid="false" aria-describedby="">/);
});

// Rule (Save fails): the failure message at the top of the form.
test('a failed save shows the failure message', () => {
  assert.match(form({ failure: 'save' }), /<p class="failure-message[^"]*" role="alert">Could not save the song\. The device&#39;s storage is full or not available\. Your text is still here — copy it somewhere safe\.<\/p>/);
});

// Rule (Help next to a field): Format and Notation each have a "?" button with its help.
test('format and notation each have their help', () => {
  const markup = form();
  assert.match(markup, /aria-label="Help: Format"[^>]*aria-controls="song-format-help"/);
  assert.match(markup, /aria-label="Help: Notation"[^>]*aria-controls="song-notation-help"/);
  assert.match(markup, /<pre class="help-example">G {11}C {8}G\nAmazing grace, how sweet<\/pre>/);
  assert.match(markup, /<pre class="help-example">\[G\]Amazing \[C\]grace, how \[G\]sweet<\/pre>/);
  assert.match(markup, /<strong>German<\/strong> — <code>H<\/code> is B, <code>B<\/code> is B flat\. Used in Slovak, Czech and German songbooks\./);
});

// Rule (Song form, UX Fields): the key shows a muted example while empty, the source
// and the video a hint below them; the other fields neither.
test('the key and the note show an example, the note, the source and the video a hint', () => {
  const markup = form();
  assert.match(markup, /id="song-key"[^>]*placeholder="e\.g\. Am"/);
  assert.equal(markup.match(/placeholder="[^"]/g).length, 3);
  assert.match(markup, /id="song-tags"[^>]*placeholder="Add a tag"/);
  assert.match(markup, /id="song-source"[^>]*aria-describedby="song-source-hint">\s*<p class="song-form__hint" id="song-source-hint">Optional, e\.g\. the name of a website<\/p>/);
  assert.match(markup, /id="song-video"[^>]*aria-describedby="song-video-hint">\s*<p class="song-form__hint" id="song-video-hint">Optional, a YouTube link, e\.g\. https:\/\/youtu\.be\/…<\/p>/);
  assert.equal(markup.match(/song-form__hint"/g).length, 3);
  assert.match(markup, /<textarea[^>]*id="song-private-note"[^>]*placeholder="e\.g\. capo 3, slower intro"\s+aria-invalid="false" aria-describedby="song-private-note-hint">/);
  assert.match(markup, /id="song-private-note-hint">Optional, not sent to a live room, but included when you export or sync the song\.</);
  const videoError = form({ errors: [{ field: 'video', message: 'Not a YouTube link.' }] });
  assert.match(videoError, /id="song-video"[^>]*aria-invalid="true" aria-describedby="song-video-hint song-video-message">[\s\S]*<p class="field-message" id="song-video-message">Not a YouTube link\.<\/p>/);
  const withError = form({ errors: [{ field: 'source', message: 'Too long: 101 characters, at most 100.' }] });
  assert.match(withError, /id="song-source"[^>]*aria-describedby="song-source-hint song-source-message"/);
});

// Rules (Edit, Delete): the edit form shows its heading and, at the end, the id line
// and then the Delete song button; the add form has neither.
test('only the edit form shows the id line and Delete song', () => {
  const song = { id: 'sample-amazing-grace', createdAt: '2026-11-28T12:00:00.000Z', updatedAt: '2026-11-28T12:00:00.000Z' };
  const markup = form({ heading: 'Edit song', song: { ...song, title: 'Amazing Grace' } });
  assert.match(markup, /<h1 class="form-bar__heading">Edit song<\/h1>/);
  assert.match(markup, /<p class="song-form__id-line">ID sample-amazing-grace · added 28 Nov 2026<\/p>\s*<button class="pill-button pill-button--danger-outline song-form__delete"[^>]*data-action="delete"[^>]*aria-controls="delete-song-dialog">Delete song<\/button>/);
  assert.doesNotMatch(form(), /id-line|data-action="delete"|delete-song-dialog/);
});

// Rule (Delete): the question names the stored song, says it cannot be undone and
// offers Cancel (the safe choice, first) and Delete (danger); the title is escaped.
test('the delete question names the song and is escaped', () => {
  const at = '2026-11-28T12:00:00.000Z';
  const song = { id: 'x', title: '<b>Tom & Jerry</b>', createdAt: at, updatedAt: at };
  // The question names the stored title, not what is typed in the form.
  const markup = form({ heading: 'Edit song', song, fields: { ...EMPTY, title: 'typed' } });
  assert.match(markup, /<dialog class="dialog" id="delete-song-dialog" aria-labelledby="delete-song-dialog-title">\s*<h2 class="dialog__title" id="delete-song-dialog-title">Delete “&lt;b&gt;Tom &amp; Jerry&lt;\/b&gt;”\?<\/h2>/);
  assert.match(markup, /<div class="dialog__content"><p>This cannot be undone\.<\/p><\/div>/);
  assert.match(markup, /<button class="pill-button pill-button--plain" type="button" value="cancel" data-dialog-choice autofocus>Cancel<\/button><button class="pill-button pill-button--danger" type="button" value="delete" data-dialog-choice >Delete<\/button>/);
  assert.doesNotMatch(markup, /<b>/);
});

// Rule (Save fails): a failed delete shows its own failure message.
test('a failed delete shows the failure message', () => {
  assert.match(form({ failure: 'delete' }), /role="alert">Could not delete the song\. The device&#39;s storage is full or not available\. Your text is still here — copy it somewhere safe\.<\/p>/);
});

// Rule (Edit, id line): the first six characters of a random id, a sample id whole;
// day, short month and year in English; "edited" only after an edit. The times are at
// noon UTC, so the dates are the same in any time zone of the test machine.
test('the id line shows the short id and the dates', () => {
  const added = '2026-11-28T12:00:00.000Z';
  const id = '3f2a91c4-7d1e-4b2a-9c3e-5a6b7c8d9e0f';
  assert.equal(idLine({ id, createdAt: added, updatedAt: added }), 'ID 3f2a91 · added 28 Nov 2026');
  assert.equal(idLine({ id, createdAt: added, updatedAt: '2026-12-02T12:00:00.000Z' }), 'ID 3f2a91 · added 28 Nov 2026 · edited 2 Dec 2026');
  assert.equal(idLine({ id: 'sample-amazing-grace', createdAt: added, updatedAt: added }), 'ID sample-amazing-grace · added 28 Nov 2026');
  // An id that only looks short or is not a UUID is shown whole.
  assert.equal(idLine({ id: 'abc', createdAt: added, updatedAt: added }), 'ID abc · added 28 Nov 2026');
});

// Rule (Security): an id from storage is escaped in the id line.
test('the id line is escaped', () => {
  const at = '2026-11-28T12:00:00.000Z';
  const markup = form({ heading: 'Edit song', song: { id: '<img src=x onerror=alert(1)>', title: 'T', createdAt: at, updatedAt: at } });
  assert.match(markup, /ID &lt;img src=x onerror=alert\(1\)&gt; · added/);
  assert.doesNotMatch(markup, /<img/);
});
